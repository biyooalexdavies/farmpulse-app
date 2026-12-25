import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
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
    const testIp = `203.0.113.${Math.floor(1 + Math.random() * 250)}`;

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
    const testIp = `198.51.100.${Math.floor(1 + Math.random() * 250)}`;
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

  test("calls Gemini Flash cleanly when authenticated and degrades gracefully on 503/429", async ({
    request,
  }) => {
    test.setTimeout(45_000);
    const testIp = `192.0.2.${Math.floor(1 + Math.random() * 250)}`;
    await signInWithOtp(request, testIp);

    const res = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      timeout: 30_000,
      data: {
        message: "My maize leaves have small yellow spots. What should I check first?",
        tier: "flash",
        plotContext: {
          cropName: "Maize",
          daysSincePlanting: 28,
          state: "Kaduna",
          lga: "Zaria",
        },
      },
    });
    expect(res.headers()["x-ratelimit-limit"]).toBe("30");
    expect(res.headers()["cache-control"]).toContain("no-store");

    if (res.status() === 200) {
      const json = (await res.json()) as {
        ok: boolean;
        reply?: string;
        model?: string;
      };
      expect(json.ok).toBe(true);
      expect(json.model).toBe("gemini-3.8-flash");
      expect(json.reply?.trim().length).toBeGreaterThan(20);
      return;
    }

    // External Gemini demand spikes return bounded 503/429/504 without leaking internals.
    expect([429, 503, 504]).toContain(res.status());
    const errJson = (await res.json()) as { ok: boolean; error?: string };
    expect(errJson.ok).toBe(false);
    expect(errJson.error).toContain("FarmPulse AI");
  });
});
