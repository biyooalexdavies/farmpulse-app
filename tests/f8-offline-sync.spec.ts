import crypto from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `offline-${suffix}@example.com`;
}

function makeTestIp(): string {
  return `10.35.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

async function signInApi(request: APIRequestContext, testIp: string): Promise<void> {
  const phone = makeTestPhone();
  const reqRes = await request.post("/api/auth/request-otp", {
    headers: { "X-Forwarded-For": testIp },
    data: { phone },
  });
  expect(reqRes.status()).toBe(200);
  const { devOtp } = (await reqRes.json()) as { devOtp?: string };
  expect(devOtp).toMatch(/^\d{6}$/);

  const verifyRes = await request.post("/api/auth/verify-otp", {
    headers: { "X-Forwarded-For": testIp },
    data: { phone, code: devOtp },
  });
  expect(verifyRes.status()).toBe(200);
}

test.describe("F8: Offline Text & Voice Crop Logging with Automatic Sync", () => {
  test("serves service worker at /sw.js", async ({ request }) => {
    const res = await request.get("/sw.js");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("javascript");
    const body = await res.text();
    expect(body).toContain("farmpulse-shell-v2");
    expect(body).toContain('if (url.pathname.startsWith("/api/")) return;');
  });

  test("enforces idempotent clientId retries and rejects cross-user clientId conflicts (409)", async ({
    browser,
  }) => {
    const ip1 = makeTestIp();
    const ip2 = makeTestIp();
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();

    try {
      await signInApi(ctx1.request, ip1);
      await signInApi(ctx2.request, ip2);

      const plotClientId = crypto.randomUUID();
      const plotPayload = {
        clientId: plotClientId,
        cropName: "Tomato",
        sizeValue: 1,
        sizeUnit: "acres",
        plantingDate: isoDaysAgo(12),
        state: "Kaduna",
        lga: "Zaria",
      };

      const plot1 = await ctx1.request.post("/api/crops", {
        headers: { "X-Forwarded-For": ip1 },
        data: plotPayload,
      });
      expect(plot1.status()).toBe(201);
      const plot1Id = ((await plot1.json()) as { plot: { id: string } }).plot.id;

      // Retry with same clientId returns the exact same plot ID (zero duplicate).
      const plotRetry = await ctx1.request.post("/api/crops", {
        headers: { "X-Forwarded-For": ip1 },
        data: plotPayload,
      });
      expect(plotRetry.status()).toBe(201);
      expect(((await plotRetry.json()) as { plot: { id: string } }).plot.id).toBe(plot1Id);

      // Different user cannot hijack the same clientId.
      const plotConflict = await ctx2.request.post("/api/crops", {
        headers: { "X-Forwarded-For": ip2 },
        data: plotPayload,
      });
      expect(plotConflict.status()).toBe(409);

      const logClientId = crypto.randomUUID();
      const logPayload = {
        clientId: logClientId,
        plotId: plot1Id,
        category: "WATERING",
        summary: "Morning irrigation",
        loggedDate: isoDaysAgo(0),
        source: "manual",
      };

      const log1 = await ctx1.request.post("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip1 },
        data: logPayload,
      });
      expect(log1.status()).toBe(201);
      const log1Id = ((await log1.json()) as { log: { id: string } }).log.id;

      const logRetry = await ctx1.request.post("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip1 },
        data: logPayload,
      });
      expect(logRetry.status()).toBe(201);
      expect(((await logRetry.json()) as { log: { id: string } }).log.id).toBe(log1Id);

      const logConflict = await ctx2.request.post("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip2 },
        data: logPayload,
      });
      expect(logConflict.status()).toBe(409);

      const listed = await ctx1.request.get("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip1 },
      });
      expect(((await listed.json()) as { logs: unknown[] }).logs).toHaveLength(1);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test("queues 5 text logs + 3 short voice notes offline, survives reload, and auto-syncs all 8", async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);
    const testIp = makeTestIp();
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": testIp });

    await page.route("**/api/ai/transcribe", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          transcript: "Watered tomato bed offline",
          model: "gemini-3.5-flash-lite",
        }),
      }),
    );

    const phone = makeTestPhone();
    await page.goto("/auth");
    await page.getByRole("button", { name: "Sign Up" }).click();
    await page.getByLabel("Email address").fill(makeTestEmail());
    await page.getByLabel("Mobile phone number").fill(phone);
    await page.getByRole("button", { name: "Send 6-Digit SMS Code" }).click();
    const otpCode = (await page.getByTestId("dev-otp-code").textContent())?.trim() ?? "";
    await page.getByLabel("6-digit SMS code").fill(otpCode);
    await page.getByRole("button", { name: "Verify & Continue" }).click();
    await expect(page).toHaveURL("/onboarding", { timeout: 15_000 });

    const nameInput = page.getByLabel("Your name");
    const stateInput = page.getByLabel("State");
    const lgaInput = page.getByLabel("Local Government Area (LGA)");
    const continueBtn = page.getByRole("button", { name: "Continue to FarmPulse" });
    await expect(async () => {
      await nameInput.fill("");
      await nameInput.fill("Kemi Offline");
      await stateInput.fill("");
      await stateInput.fill("Kaduna");
      await lgaInput.fill("");
      await lgaInput.fill("Zaria");
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Create a Tomato plot while online so snapshot caches it.
    const bottomNav = page.getByRole("navigation", { name: "Bottom navigation" });
    await expect(async () => {
      await bottomNav.getByRole("button", { name: "Crops" }).click();
      await expect(page.getByRole("heading", { name: "Crop Tracker" })).toBeVisible({
        timeout: 2_000,
      });
    }).toPass();
    await expect(page.getByText("No crop plots yet.")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "+ Add Crop" }).click();
    await page.getByLabel("Crop name *").fill("Tomato");
    await page.getByLabel("Plot size *").fill("1");
    await page.getByLabel("Planting date *").fill(isoDaysAgo(10));
    await page.getByRole("button", { name: "Save Plot" }).click();
    await expect(page.getByRole("heading", { name: "Tomato" })).toBeVisible({ timeout: 15_000 });

    const plotId = await page.locator("li[data-plot-id]").first().getAttribute("data-plot-id");
    expect(plotId).toBeTruthy();

    // Go offline and queue 5 text logs via the real UI form.
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    await expect(page.getByTestId("offline-sync-banner")).toContainText("You are offline.");

    for (let i = 1; i <= 5; i += 1) {
      const submitBtn = page.getByRole("button", { name: "Queue Offline Log" });
      await page.getByLabel("What did you do? *").fill(`Offline text log ${i}`);
      await expect(submitBtn).toBeEnabled();
      await submitBtn.click();
      await expect(page.getByTestId("offline-pending-badge")).toHaveText(
        `${i} log${i === 1 ? "" : "s"} waiting for signal`,
      );
    }

    // Queue 3 compressed offline voice notes (< 100 KB each) into IndexedDB directly.
    const voiceClientIds = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    await page.evaluate(
      async ({ targetPlotId, loggedDate, clientIds }) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open("farmpulse-offline", 1);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const tx = db.transaction("queuedVoiceLogs", "readwrite");
        const store = tx.objectStore("queuedVoiceLogs");
        clientIds.forEach((clientId, idx) => {
          store.put({
            clientId,
            plotId: targetPlotId,
            plotCropName: "Tomato",
            category: "WATERING",
            loggedDate,
            mimeType: "audio/webm",
            dataBase64: "GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZw==",
            sizeBytes: 2048,
            durationSeconds: 8,
            createdAt: new Date(Date.now() + idx + 1).toISOString(),
          });
        });
        await new Promise<void>((resolve, reject) => {
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      },
      { targetPlotId: plotId!, loggedDate: isoDaysAgo(0), clientIds: voiceClientIds },
    );

    // Confirm IndexedDB persistence across a full page reload while the server is unreachable.
    await page.route("**/api/health", (route) => route.abort());
    await context.setOffline(false);
    await page.reload();
    await expect(async () => {
      await bottomNav.getByRole("button", { name: "Crops" }).click();
      await expect(page.getByRole("heading", { name: "Crop Tracker" })).toBeVisible({
        timeout: 2_000,
      });
    }).toPass();
    await expect(page.getByTestId("offline-pending-badge")).toHaveText(
      "8 logs waiting for signal",
      {
        timeout: 15_000,
      },
    );

    // Restore server reachability -> automatic online sync flushes all 8 logs with zero duplicates.
    await page.unroute("**/api/health");
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(page.getByTestId("offline-pending-badge")).toBeHidden({ timeout: 45_000 });

    const serverLogsRes = await context.request.get("/api/crops/logs", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(serverLogsRes.status()).toBe(200);
    const serverLogs = ((await serverLogsRes.json()) as { logs: Array<{ summary: string }> }).logs;
    expect(serverLogs).toHaveLength(8);
    expect(serverLogs.some((l) => l.summary === "Offline text log 5")).toBe(true);
    expect(serverLogs.filter((l) => l.summary === "Watered tomato bed offline")).toHaveLength(3);
  });
});
