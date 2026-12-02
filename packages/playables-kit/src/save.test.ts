import { describe, expect, it, vi } from "vitest";
import { createLocalHost } from "./local-host.ts";
import { createSaveStore, SAVE_LIMIT_BYTES, SAVE_SOFT_LIMIT_BYTES } from "./save.ts";

interface V2 {
  coins: number;
  skins: string[];
}

function setup(savedData = "", migrate?: (data: unknown, from: number) => V2) {
  const host = createLocalHost({ savedData });
  const onWarning = vi.fn<(message: string) => void>();
  const store = createSaveStore<V2>(host, {
    version: 2,
    initial: () => ({ coins: 0, skins: [] }),
    onWarning,
    ...(migrate ? { migrate } : {}),
  });
  return { host, store, onWarning };
}

describe("createSaveStore", () => {
  it("returns the initial state for a first-time player", async () => {
    const { store } = setup();
    expect(await store.load()).toEqual({ coins: 0, skins: [] });
  });

  it("round-trips data through a versioned envelope", async () => {
    const { host, store } = setup();
    await store.load();
    await store.save({ coins: 5, skins: ["cat"] });
    expect(host.savedData).toBe('{"v":2,"d":{"coins":5,"skins":["cat"]}}');

    const reloaded = setup(host.savedData);
    expect(await reloaded.store.load()).toEqual({ coins: 5, skins: ["cat"] });
  });

  it("refuses to save before load resolves, as the SDK requires", async () => {
    const { store, host } = setup();
    await expect(store.save({ coins: 1, skins: [] })).rejects.toMatchObject({
      code: "SAVE_BEFORE_LOAD",
    });
    expect(host.calls.some((c) => c.type === "saveData")).toBe(false);
  });

  it("calls loadData only once for concurrent loads", async () => {
    const { store, host } = setup();
    await Promise.all([store.load(), store.load()]);
    expect(host.calls.filter((c) => c.type === "loadData")).toHaveLength(1);
  });

  it("migrates saves written by an older version", async () => {
    const migrate = vi.fn((data: unknown) => ({
      coins: (data as { gold: number }).gold,
      skins: [],
    }));
    const { store } = setup('{"v":1,"d":{"gold":9}}', migrate);
    expect(await store.load()).toEqual({ coins: 9, skins: [] });
    expect(migrate).toHaveBeenCalledWith({ gold: 9 }, 1);
  });

  it.each([
    ["corrupt JSON", "{oops"],
    ["a save without envelope", '{"coins":3}'],
    ["an older version without migrate", '{"v":1,"d":{}}'],
    ["a newer version", '{"v":3,"d":{}}'],
  ])("warns and starts fresh on %s", async (_label, raw) => {
    const { store, onWarning } = setup(raw);
    expect(await store.load()).toEqual({ coins: 0, skins: [] });
    expect(onWarning).toHaveBeenCalledOnce();
  });

  it("coalesces writes made while one is in flight", async () => {
    const { store, host } = setup();
    await store.load();
    const writes = [1, 2, 3, 4].map((coins) => store.save({ coins, skins: [] }));
    await Promise.all(writes);
    const saved = host.calls
      .filter((c) => c.type === "saveData")
      .map((c) => JSON.parse(c.data) as unknown);
    expect(saved).toEqual([
      { v: 2, d: { coins: 1, skins: [] } },
      { v: 2, d: { coins: 4, skins: [] } },
    ]);
    expect(store.current).toEqual({ coins: 4, skins: [] });
  });

  it("rejects saves at or above the hard limit without calling the SDK", async () => {
    const { store, host } = setup();
    await store.load();
    const huge = "x".repeat(SAVE_LIMIT_BYTES / 2);
    await expect(store.save({ coins: 0, skins: [huge] })).rejects.toMatchObject({
      code: "SIZE_LIMIT_EXCEEDED",
    });
    expect(host.calls.some((c) => c.type === "saveData")).toBe(false);
  });

  it("warns above the soft limit but still saves", async () => {
    const { store, onWarning, host } = setup();
    await store.load();
    await store.save({ coins: 0, skins: ["x".repeat(SAVE_SOFT_LIMIT_BYTES / 2)] });
    expect(onWarning).toHaveBeenCalledOnce();
    expect(host.calls.some((c) => c.type === "saveData")).toBe(true);
  });

  it("rejects every waiter of a failed write with a KitError", async () => {
    const { store, host } = setup();
    await store.load();
    vi.spyOn(host.game, "saveData").mockRejectedValue(undefined);
    await expect(store.save({ coins: 1, skins: [] })).rejects.toMatchObject({ code: "UNKNOWN" });
  });
});
