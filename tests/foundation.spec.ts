import { expect, test } from "@playwright/test";

test.describe("Foundation smoke checks", () => {
  test("home page renders FarmPulse header on 360x800 with zero horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "FarmPulse" })).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test("applies Google Sans font and responsive letter spacing below -0.35px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");

    const mobile = await page.evaluate(() => {
      const bodyStyle = getComputedStyle(document.body);
      const h1 = document.querySelector("h1");
      const h1Style = h1 ? getComputedStyle(h1) : null;
      return {
        fontFamily: bodyStyle.fontFamily,
        bodySpacing: parseFloat(bodyStyle.letterSpacing),
        h1Spacing: h1Style ? parseFloat(h1Style.letterSpacing) : 0,
      };
    });

    expect(mobile.fontFamily.toLowerCase()).toContain("google sans");
    expect(mobile.bodySpacing).toBeLessThan(-0.35);
    expect(mobile.h1Spacing).toBeLessThan(-0.35);

    await page.setViewportSize({ width: 1280, height: 720 });
    const desktop = await page.evaluate(() => {
      const bodyStyle = getComputedStyle(document.body);
      const h1 = document.querySelector("h1");
      const h1Style = h1 ? getComputedStyle(h1) : null;
      return {
        bodySpacing: parseFloat(bodyStyle.letterSpacing),
        h1Spacing: h1Style ? parseFloat(h1Style.letterSpacing) : 0,
      };
    });

    expect(desktop.bodySpacing).toBeLessThan(mobile.bodySpacing);
    expect(desktop.h1Spacing).toBeLessThan(mobile.h1Spacing);
    expect(desktop.bodySpacing).toBeLessThan(-0.35);
    expect(desktop.h1Spacing).toBeLessThan(-0.35);
  });

  test("/api/health enforces rate limits, no-store, origin, and auth on POST", async ({
    request,
  }) => {
    const testIp = `10.27.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;

    const getRes = await request.get("/api/health", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(getRes.status()).toBe(200);
    expect(getRes.headers()["x-ratelimit-limit"]).toBe("60");
    expect(getRes.headers()["cache-control"]).toContain("no-store");

    const csrfRes = await request.post("/api/health", {
      headers: { Origin: "https://evil.example", "X-Forwarded-For": testIp },
      data: { label: "blocked" },
    });
    expect(csrfRes.status()).toBe(403);
    expect(csrfRes.headers()["cache-control"]).toContain("no-store");

    const unauthPost = await request.post("/api/health", {
      headers: { "X-Forwarded-For": testIp },
      data: { label: "unauthorized" },
    });
    expect(unauthPost.status()).toBe(401);
    expect(unauthPost.headers()["x-ratelimit-limit"]).toBe("10");
    expect(unauthPost.headers()["cache-control"]).toContain("no-store");
  });

  test("serves HTTP security headers and protects POST /api/cron/purge-voice", async ({
    request,
  }) => {
    const testIp = `10.28.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;

    const homeRes = await request.get("/");
    expect(homeRes.status()).toBe(200);
    expect(homeRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(homeRes.headers()["x-frame-options"]).toBe("DENY");
    expect(homeRes.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(homeRes.headers()["cross-origin-opener-policy"]).toBe("same-origin");
    expect(homeRes.headers()["permissions-policy"]).toContain("camera=(self)");
    expect(homeRes.headers()["permissions-policy"]).toContain("microphone=(self)");

    const cronRes = await request.post("/api/cron/purge-voice", {
      headers: { "X-Forwarded-For": testIp, Authorization: "Bearer wrong-secret" },
    });
    expect([401, 503]).toContain(cronRes.status());
    expect(cronRes.headers()["x-ratelimit-limit"]).toBe("10");
    expect(cronRes.headers()["cache-control"]).toContain("no-store");
  });
});
