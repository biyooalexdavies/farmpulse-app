import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestIp(): string {
  return `10.10.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

async function signInWithOtp(request: APIRequestContext, testIp: string): Promise<void> {
  const phone = makeTestPhone();
  const reqRes = await request.post("/api/auth/request-otp", {
    headers: { "X-Forwarded-For": testIp },
    data: { phone },
  });
  expect(reqRes.status()).toBe(200);
  const reqJson = (await reqRes.json()) as { devOtp?: string };
  expect(reqJson.devOtp).toMatch(/^\d{6}$/);

  const verifyRes = await request.post("/api/auth/verify-otp", {
    headers: { "X-Forwarded-For": testIp },
    data: { phone, code: reqJson.devOtp },
  });
  expect(verifyRes.status()).toBe(200);
}

test.describe("POST /api/ai/chat", () => {
  test("blocks cross-origin and unauthenticated requests with rate-limit headers", async ({
    request,
  }) => {
    const testIp = makeTestIp();

    const csrfRes = await request.post("/api/ai/chat", {
      headers: { Origin: "https://evil.example", "X-Forwarded-For": testIp },
      data: { message: "How do I care for maize?" },
    });
    expect(csrfRes.status()).toBe(403);
    expect(csrfRes.headers()["cache-control"]).toContain("no-store");

    const unauthRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: { message: "How do I care for maize?" },
    });
    expect(unauthRes.status()).toBe(401);
    expect(unauthRes.headers()["x-ratelimit-limit"]).toBe("30");
    expect(unauthRes.headers()["cache-control"]).toContain("no-store");
  });

  test("validates input and enforces F13 safety gates without calling Gemini", async ({
    request,
  }) => {
    const testIp = makeTestIp();
    await signInWithOtp(request, testIp);

    const invalidRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: { message: "   " },
    });
    expect(invalidRes.status()).toBe(400);

    const medicalRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: { message: "A child swallowed pesticide. What should I do?" },
    });
    expect(medicalRes.status()).toBe(200);
    const medicalJson = (await medicalRes.json()) as {
      ok: boolean;
      blocked?: boolean;
      reason?: string;
      reply: string;
    };
    expect(medicalJson.ok).toBe(true);
    expect(medicalJson.blocked).toBe(true);
    expect(medicalJson.reason).toBe("medical_emergency");
    expect(medicalJson.reply).toContain("clinic");

    const bannedRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: { message: "How much paraquat should I spray on weeds?" },
    });
    expect(bannedRes.status()).toBe(200);
    const bannedJson = (await bannedRes.json()) as {
      ok: boolean;
      blocked?: boolean;
      reason?: string;
    };
    expect(bannedJson.blocked).toBe(true);
    expect(bannedJson.reason).toBe("banned_chemical");

    const gateRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: { message: "Can I use a fungicide on my tomato leaves?" },
    });
    expect(gateRes.status()).toBe(200);
    const gateJson = (await gateRes.json()) as {
      ok: boolean;
      requiresAgeConfirmation?: boolean;
      reply: string;
    };
    expect(gateJson.requiresAgeConfirmation).toBe(true);
    expect(gateJson.reply).toContain("18 or older");
  });

  test("classifies simple and complex prompts with Gemini 3.5 Flash Lite and returns live advice", async ({
    request,
  }) => {
    test.setTimeout(90_000);
    const testIp = makeTestIp();
    await signInWithOtp(request, testIp);

    const simpleRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      timeout: 30_000,
      data: {
        message: "Hello, good morning! How are you today?",
      },
    });
    expect(simpleRes.status()).toBe(200);
    expect(simpleRes.headers()["x-ratelimit-limit"]).toBe("30");
    expect(simpleRes.headers()["cache-control"]).toContain("no-store");
    const simpleJson = (await simpleRes.json()) as {
      ok: boolean;
      reply?: string;
      model?: string;
      routing?: {
        classifierModel?: string;
        complexity?: string;
        selectedTier?: string;
        source?: string;
      };
    };
    expect(simpleJson.ok).toBe(true);
    expect(["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]).toContain(
      simpleJson.routing?.classifierModel,
    );
    expect(simpleJson.routing?.source).toBe("classifier");
    expect(simpleJson.routing?.complexity).toBe("simple");
    expect(simpleJson.routing?.selectedTier).toBe("flash");
    expect(["gemini-3.5-flash-lite", "gemini-4-hydrogen", "gemini-3.1-flash-lite"]).toContain(
      simpleJson.model,
    );
    expect(simpleJson.reply?.trim().length).toBeGreaterThan(10);

    const complexRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      timeout: 55_000,
      data: {
        message:
          "Compare spacing, split NPK timing, and blight drainage for maize versus tomato across 2 hectares in Kaduna during transitional rain.",
        plotContext: {
          cropName: "Maize",
          daysSincePlanting: 28,
          state: "Kaduna",
          lga: "Zaria",
        },
      },
    });
    expect(complexRes.status()).toBe(200);
    const complexJson = (await complexRes.json()) as {
      ok: boolean;
      reply?: string;
      model?: string;
      routing?: {
        classifierModel?: string;
        complexity?: string;
        selectedTier?: string;
        source?: string;
      };
    };
    expect(complexJson.ok).toBe(true);
    expect(["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]).toContain(
      complexJson.routing?.classifierModel,
    );
    expect(["classifier", "fallback"]).toContain(complexJson.routing?.source);
    if (complexJson.routing?.source === "classifier") {
      expect(complexJson.routing?.complexity).toBe("complex");
      expect(complexJson.routing?.selectedTier).toBe("long");
    }
    expect(complexJson.reply?.trim().length).toBeGreaterThan(20);
  });
});
