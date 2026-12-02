import { describe, expect, it, vi } from "vitest";
import { KitError } from "./errors.ts";
import { createPlayablesKit, type PlayablesKitOptions } from "./kit.ts";
import { createLocalHost, type LocalHostOptions } from "./local-host.ts";

interface Progress {
  level: number;
}

function setup(
  hostOptions: LocalHostOptions = {},
  overrides: Partial<PlayablesKitOptions<Progress, "en" | "vi">> = {},
) {
  const host = createLocalHost(hostOptions);
  const onWarning = vi.fn<(message: string) => void>();
  const kit = createPlayablesKit<Progress, "en" | "vi">({
    host,
    languages: ["en", "vi"],
    save: { version: 1, initial: () => ({ level: 1 }) },
    onWarning,
    ...overrides,
  });
  return { host, kit, onWarning };
}

describe("createPlayablesKit", () => {
  it("rejects a language list without English", () => {
    expect(() =>
      createPlayablesKit({
        host: createLocalHost(),
        languages: ["vi"],
        save: { version: 1, initial: () => ({}) },
      }),
    ).toThrow(KitError);
  });

  it("uses the local host outside YouTube", () => {
    const { kit } = setup();
    expect(kit.env).toBe("local");
  });

  describe("lifecycle", () => {
    it("calls firstFrameReady then gameReady exactly once each", () => {
      const { host, kit } = setup();
      kit.lifecycle.firstFrameReady();
      kit.lifecycle.firstFrameReady();
      kit.lifecycle.gameReady();
      kit.lifecycle.gameReady();
      expect(host.calls.map((c) => c.type)).toEqual(["firstFrameReady", "gameReady"]);
      expect(kit.lifecycle.phase).toBe("ready");
    });

    it("repairs a gameReady call that skipped firstFrameReady", () => {
      const { host, kit, onWarning } = setup();
      kit.lifecycle.gameReady();
      expect(host.calls.map((c) => c.type)).toEqual(["firstFrameReady", "gameReady"]);
      expect(onWarning).toHaveBeenCalledOnce();
    });
  });

  describe("pause and resume", () => {
    it("tracks pause state and notifies listeners once per transition", () => {
      const { host, kit } = setup();
      const onPause = vi.fn();
      const onResume = vi.fn();
      kit.pause.onPause(onPause);
      kit.pause.onResume(onResume);

      host.pause();
      host.pause();
      expect(kit.pause.paused).toBe(true);
      expect(onPause).toHaveBeenCalledOnce();

      host.resume();
      expect(kit.pause.paused).toBe(false);
      expect(onResume).toHaveBeenCalledOnce();
    });

    it("keeps notifying other listeners when one throws, and logs it to YouTube", () => {
      const { host, kit } = setup();
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const healthy = vi.fn();
      kit.pause.onPause(() => {
        throw new Error("boom");
      });
      kit.pause.onPause(healthy);
      host.pause();
      expect(healthy).toHaveBeenCalledOnce();
      expect(host.calls.some((c) => c.type === "logError")).toBe(true);
      consoleError.mockRestore();
    });

    it("stops listening after dispose", () => {
      const { host, kit } = setup();
      const onPause = vi.fn();
      kit.pause.onPause(onPause);
      kit.dispose();
      host.pause();
      expect(onPause).not.toHaveBeenCalled();
    });
  });

  describe("audio", () => {
    it("emits the current state on subscribe, then each change", () => {
      const { host, kit } = setup({ audioEnabled: false });
      const listener = vi.fn();
      kit.audio.subscribe(listener);
      host.setAudioEnabled(true);
      host.setAudioEnabled(false);
      expect(listener.mock.calls).toEqual([[false], [true], [false]]);
      expect(kit.audio.enabled).toBe(false);
    });
  });

  describe("language", () => {
    it("maps the YouTube language to a supported one", async () => {
      expect(await setup({ language: "vi-VN" }).kit.language()).toBe("vi");
      expect(await setup({ language: "ja-JP" }).kit.language()).toBe("en");
    });

    it("falls back to the first language when the SDK fails", async () => {
      const { host, kit, onWarning } = setup();
      vi.spyOn(host.system, "getLanguage").mockRejectedValue(undefined);
      expect(await kit.language()).toBe("en");
      expect(onWarning).toHaveBeenCalledOnce();
    });
  });

  describe("engagement", () => {
    it("sends integer scores and rejects others", async () => {
      const { host, kit } = setup();
      await kit.sendScore(42);
      expect(host.calls).toContainEqual({ type: "sendScore", value: 42 });
      await expect(kit.sendScore(1.5)).rejects.toMatchObject({ code: "INVALID_PARAMS" });
      await expect(kit.sendScore(Number.MAX_SAFE_INTEGER + 1)).rejects.toBeInstanceOf(KitError);
    });

    it("opens videos and playables with the right content type", async () => {
      const { host, kit } = setup();
      await kit.openVideo("dQw4w9WgXcQ");
      await kit.openPlayable("UgkxPlayable");
      expect(host.calls).toEqual([
        { type: "openYTContent", id: "dQw4w9WgXcQ", contentType: 0 },
        { type: "openYTContent", id: "UgkxPlayable", contentType: 1 },
      ]);
    });

    it("wraps SDK rejections, including undefined ones", async () => {
      const { host, kit } = setup();
      vi.spyOn(host.engagement, "sendScore").mockRejectedValue(undefined);
      await expect(kit.sendScore(1)).rejects.toMatchObject({ code: "UNKNOWN" });
      vi.spyOn(host.engagement, "sendScore").mockRejectedValue(
        Object.assign(new Error("later"), { errorType: 1 }),
      );
      await expect(kit.sendScore(1)).rejects.toMatchObject({ code: "API_UNAVAILABLE" });
    });
  });

  describe("ads", () => {
    it("reports whether a rewarded ad granted its reward", async () => {
      expect(await setup({ rewardGranted: true }).kit.ads.rewarded("extra_life")).toBe(true);
      expect(await setup({ rewardGranted: false }).kit.ads.rewarded("extra_life")).toBe(false);
    });
  });

  it("flushes pending saves when YouTube pauses the game", async () => {
    const { host, kit } = setup();
    await kit.save.load();
    void kit.save.save({ level: 7 });
    host.pause();
    await kit.save.flush();
    expect(JSON.parse(host.savedData)).toEqual({ v: 1, d: { level: 7 } });
  });
});
