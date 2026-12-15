import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  CLOUDFLARE_FLUX_MODEL,
  createCloudflareFluxClient,
  ImageProviderError,
  type ImageTransport,
  type ImageTransportRequest,
} from "./image-cloudflare.ts";
import { readPngDimensions } from "./visual-contract.ts";

const FAKE_ACCOUNT_ID = "test-account-id";
const FAKE_TOKEN = "test-token-that-must-never-be-logged";

async function solidPng(
  width: number,
  height: number,
  format: "png" | "jpeg" = "png",
): Promise<Buffer> {
  const pixels = Buffer.alloc(width * height * 4);
  for (let offset = 0; offset < pixels.length; offset += 4) {
    pixels[offset] = 48;
    pixels[offset + 1] = 120;
    pixels[offset + 2] = 64;
    pixels[offset + 3] = 255;
  }
  const image = sharp(pixels, { raw: { width, height, channels: 4 } });
  return format === "png" ? image.png().toBuffer() : image.jpeg().toBuffer();
}

function successEnvelope(imageBase64: string): string {
  return JSON.stringify({
    success: true,
    errors: [],
    messages: [],
    result: { image: imageBase64 },
  });
}

interface RecordedTransport {
  transport: ImageTransport;
  requests: ImageTransportRequest[];
}

/** Fake transport that answers with a PNG of the requested size, like the real model. */
function fakePngTransport(format: "png" | "jpeg" = "png"): RecordedTransport {
  const requests: ImageTransportRequest[] = [];
  const transport: ImageTransport = async (request) => {
    requests.push(request);
    const width = Number(request.body.get("width"));
    const height = Number(request.body.get("height"));
    const png = await solidPng(width, height, format);
    return {
      status: 200,
      bodyText: successEnvelope(png.toString("base64")),
      headers: { "cf-ray": "test-ray-123" },
    };
  };
  return { transport, requests };
}

function clientWith(transport: ImageTransport) {
  return createCloudflareFluxClient({
    accountId: FAKE_ACCOUNT_ID,
    apiToken: FAKE_TOKEN,
    transport,
  });
}

async function caught(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error: unknown) {
    if (error instanceof Error) return error;
    throw new Error("expected an Error rejection", { cause: error });
  }
  throw new Error("expected the promise to reject");
}

describe("createCloudflareFluxClient", () => {
  it("names the missing credential variable without printing any value", () => {
    expect(() =>
      createCloudflareFluxClient({ accountId: " ", apiToken: FAKE_TOKEN, transport: undefined }),
    ).toThrow("CLOUDFLARE_ACCOUNT_ID is missing or blank");
    expect(() =>
      createCloudflareFluxClient({
        accountId: FAKE_ACCOUNT_ID,
        apiToken: "",
        transport: undefined,
      }),
    ).toThrow("CLOUDFLARE_API_TOKEN is missing or blank");
  });

  it("sends prompt, width and height as multipart form data and never sends steps", async () => {
    const { transport, requests } = fakePngTransport();
    const result = await clientWith(transport).generate({
      prompt: "a potted tree",
      width: 512,
      height: 384,
      referenceImage: undefined,
    });
    expect(requests).toHaveLength(1);
    const request = requests[0];
    if (!request) throw new Error("transport was not called");
    expect(request.method).toBe("POST");
    expect(request.url).toContain(`/accounts/${FAKE_ACCOUNT_ID}/ai/run/${CLOUDFLARE_FLUX_MODEL}`);
    expect(request.headers.authorization).toBe(`Bearer ${FAKE_TOKEN}`);
    expect(request.body.get("prompt")).toBe("a potted tree");
    expect(request.body.get("width")).toBe("512");
    expect(request.body.get("height")).toBe("384");
    expect(request.body.get("steps")).toBeNull();
    expect(request.body.get("input_image_0")).toBeNull();
    expect(result.width).toBe(512);
    expect(result.height).toBe(384);
    expect(result.requestId).toBe("test-ray-123");
    await expect(readPngDimensions(result.png)).resolves.toEqual({ width: 512, height: 384 });
  });

  it("sends the reference crop as binary input_image_0", async () => {
    const { transport, requests } = fakePngTransport();
    const reference = await solidPng(120, 90);
    await clientWith(transport).generate({
      prompt: "same tree, isolated",
      width: 256,
      height: 256,
      referenceImage: new Uint8Array(reference),
    });
    const request = requests[0];
    if (!request) throw new Error("transport was not called");
    const entry = request.body.get("input_image_0");
    if (entry === null || typeof entry === "string") {
      throw new Error("input_image_0 must be a binary file entry");
    }
    expect(entry.type).toBe("image/png");
    expect(entry.name).toBe("reference.png");
    const sent = Buffer.from(await entry.arrayBuffer());
    await expect(readPngDimensions(sent)).resolves.toEqual({ width: 120, height: 90 });
  });

  it("normalizes a JPEG base64 payload into PNG bytes", async () => {
    const { transport } = fakePngTransport("jpeg");
    const result = await clientWith(transport).generate({
      prompt: "a potted tree",
      width: 256,
      height: 256,
      referenceImage: undefined,
    });
    expect(result.png.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  });

  it("rejects output edges outside 256..1920 before any transport call", async () => {
    const { transport, requests } = fakePngTransport();
    const client = clientWith(transport);
    const small = await caught(
      client.generate({ prompt: "x", width: 128, height: 256, referenceImage: undefined }),
    );
    expect(small.message).toContain("width must be an integer between 256 and 1920");
    const large = await caught(
      client.generate({ prompt: "x", width: 256, height: 2048, referenceImage: undefined }),
    );
    expect(large.message).toContain("height must be an integer between 256 and 1920");
    expect(requests).toHaveLength(0);
  });

  it("rejects a reference image that is not smaller than 512x512 before any transport call", async () => {
    const { transport, requests } = fakePngTransport();
    const reference = await solidPng(512, 512);
    const error = await caught(
      clientWith(transport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: new Uint8Array(reference),
      }),
    );
    expect(error.message).toContain("smaller than 512x512");
    expect(requests).toHaveLength(0);
  });

  it("rejects header-only, truncated and non-PNG references before any transport call", async () => {
    const { transport, requests } = fakePngTransport();
    const valid = await solidPng(64, 64);
    const headerOnly = valid.subarray(0, 33);
    const truncated = valid.subarray(0, Math.floor(valid.length / 2));
    const jpeg = await solidPng(64, 64, "jpeg");
    for (const reference of [headerOnly, truncated, jpeg]) {
      const error = await caught(
        clientWith(transport).generate({
          prompt: "x",
          width: 256,
          height: 256,
          referenceImage: new Uint8Array(reference),
        }),
      );
      expect(error.message).toContain("fully decodable PNG");
    }
    expect(requests).toHaveLength(0);
  });

  it("reports a failed envelope with its code and message but never the token", async () => {
    const transport: ImageTransport = () =>
      Promise.resolve({
        status: 200,
        bodyText: JSON.stringify({
          success: false,
          errors: [{ code: 4001, message: "prompt rejected by policy" }],
          result: null,
        }),
        headers: {},
      });
    const error = await caught(
      clientWith(transport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: undefined,
      }),
    );
    expect(error).toBeInstanceOf(ImageProviderError);
    expect(error.message).toContain("code 4001");
    expect(error.message).toContain("prompt rejected by policy");
    expect(error.message).not.toContain(FAKE_TOKEN);
  });

  it("redacts credentials echoed in a provider error code and message", async () => {
    const transport: ImageTransport = () =>
      Promise.resolve({
        status: 403,
        bodyText: JSON.stringify({
          success: false,
          errors: [
            {
              code: `denied-${FAKE_ACCOUNT_ID}`,
              message: `Rejected Authorization: Bearer ${FAKE_TOKEN} for account ${FAKE_ACCOUNT_ID} with token ${FAKE_TOKEN}`,
            },
          ],
          result: null,
        }),
        headers: { "cf-ray": "safe-ray-1" },
      });
    const error = await caught(
      clientWith(transport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: undefined,
      }),
    );
    expect(error).toBeInstanceOf(ImageProviderError);
    expect(error.message).not.toContain(FAKE_TOKEN);
    expect(error.message).not.toContain(FAKE_ACCOUNT_ID);
    expect(error.message).toContain("[redacted]");
    if (error instanceof ImageProviderError) {
      expect(error.requestId).toBe("safe-ray-1");
      expect(error.status).toBe(403);
    }
  });

  it("drops a credential-bearing request identifier header on failure and success", async () => {
    const failingTransport: ImageTransport = () =>
      Promise.resolve({
        status: 403,
        bodyText: JSON.stringify({
          success: false,
          errors: [{ code: 1000, message: "denied" }],
          result: null,
        }),
        headers: { "cf-ray": FAKE_TOKEN },
      });
    const failure = await caught(
      clientWith(failingTransport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: undefined,
      }),
    );
    expect(failure).toBeInstanceOf(ImageProviderError);
    if (failure instanceof ImageProviderError) {
      expect(failure.requestId).toBeUndefined();
    }
    expect(failure.message).not.toContain(FAKE_TOKEN);

    const png = await solidPng(256, 256);
    const succeedingTransport: ImageTransport = () =>
      Promise.resolve({
        status: 200,
        bodyText: successEnvelope(png.toString("base64")),
        headers: { "x-request-id": FAKE_TOKEN },
      });
    const result = await clientWith(succeedingTransport).generate({
      prompt: "x",
      width: 256,
      height: 256,
      referenceImage: undefined,
    });
    expect(result.requestId).toBeUndefined();
  });

  it("does not leak a non-JSON response body into the error message", async () => {
    const transport: ImageTransport = () =>
      Promise.resolve({
        status: 502,
        bodyText: `bad gateway near ${FAKE_TOKEN} and ${FAKE_ACCOUNT_ID}`,
        headers: {},
      });
    const error = await caught(
      clientWith(transport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: undefined,
      }),
    );
    expect(error.message).toContain("HTTP 502");
    expect(error.message).toContain("non-JSON");
    expect(error.message).not.toContain(FAKE_TOKEN);
    expect(error.message).not.toContain(FAKE_ACCOUNT_ID);
  });

  it("refuses a URL-valued image instead of fetching it", async () => {
    const requests: ImageTransportRequest[] = [];
    const urlTransport: ImageTransport = (request) => {
      requests.push(request);
      return Promise.resolve({
        status: 200,
        bodyText: successEnvelope("https://example.com/should-not-be-fetched.png"),
        headers: {},
      });
    };
    const error = await caught(
      clientWith(urlTransport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: undefined,
      }),
    );
    expect(error.message).toContain("instead of base64");
    expect(requests).toHaveLength(1);
  });

  it("rejects undecodable image bytes and dimension mismatches", async () => {
    const garbageTransport: ImageTransport = () =>
      Promise.resolve({
        status: 200,
        bodyText: successEnvelope(Buffer.from("not an image").toString("base64")),
        headers: {},
      });
    const garbageError = await caught(
      clientWith(garbageTransport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: undefined,
      }),
    );
    expect(garbageError.message).toContain("could not be decoded");

    const wrongSize = await solidPng(256, 256);
    const mismatchTransport: ImageTransport = () =>
      Promise.resolve({
        status: 200,
        bodyText: successEnvelope(wrongSize.toString("base64")),
        headers: {},
      });
    const mismatchError = await caught(
      clientWith(mismatchTransport).generate({
        prompt: "x",
        width: 512,
        height: 384,
        referenceImage: undefined,
      }),
    );
    expect(mismatchError.message).toContain("256x256");
    expect(mismatchError.message).toContain("512x384");
  });

  it("wraps a transport failure without leaking credential material", async () => {
    const transport: ImageTransport = () =>
      Promise.reject(new Error(`dial failed for ${FAKE_TOKEN}`));
    const error = await caught(
      clientWith(transport).generate({
        prompt: "x",
        width: 256,
        height: 256,
        referenceImage: undefined,
      }),
    );
    expect(error.message).toContain("before a response was received");
    expect(error.message).not.toContain(FAKE_TOKEN);
  });
});
