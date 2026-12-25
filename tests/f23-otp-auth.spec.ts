import { expect, test } from "@playwright/test";

function makeTestIp(): string {
  return `10.23.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `farmer-${suffix}@example.com`;
}

test.describe("F23: Phone Number OTP Registration & Session Security", () => {
  test("F23: new user completes OTP login, onboarding, session persistence, and logout on 360x800", async ({
    page,
    context,
  }) => {
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });
    const phone = makeTestPhone();
    await page.goto("/auth");
    const sendBtn = page.getByRole("button", { name: "Send 6-Digit SMS Code" });
    await expect(async () => {
      await page.getByLabel("Mobile phone number").fill(phone);
      await expect(sendBtn).toBeEnabled();
    }).toPass();
    await sendBtn.click();

    const otpCode = (await page.getByTestId("dev-otp-code").textContent())?.trim() ?? "";
    expect(otpCode).toMatch(/^\d{6}$/);

    // Focus moves to the OTP input and links hint via aria-describedby
    const otpInput = page.getByLabel("6-digit SMS code");
    await expect(otpInput).toBeFocused();
    await expect(otpInput).toHaveAttribute("aria-describedby", "login-otp-hint");

    // Invalid code should fail cleanly without signing in
    const wrongCode = otpCode === "000000" ? "111111" : "000000";
    await otpInput.fill(wrongCode);
    await page.getByRole("button", { name: "Verify & Continue" }).click();
    await expect(page.getByText("Incorrect 6-digit code")).toBeVisible();
    await expect(otpInput).toHaveAttribute("aria-invalid", "true");
    await expect(otpInput).toHaveAttribute("aria-describedby", "login-otp-hint login-otp-error");

    // Valid code logs in and navigates to onboarding
    await page.getByLabel("6-digit SMS code").fill(otpCode);
    await page.getByRole("button", { name: "Verify & Continue" }).click();
    await expect(page).toHaveURL("/onboarding", { timeout: 15_000 });

    const onboardingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(onboardingOverflow).toBe(false);

    const continueBtn = page.getByRole("button", { name: "Continue to FarmPulse" });
    await expect(async () => {
      await page.getByLabel("Your name").fill("Chidinma Okafor");
      await page.getByLabel("State").fill("Ogun");
      await page.getByLabel("Local Government Area (LGA)").fill("Abeokuta South");
      await expect(continueBtn).toBeEnabled();
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Session persists across reload
    await page.reload();
    await expect(page).toHaveURL("/dashboard");
    await expect(page.getByRole("heading", { name: "Farmer Dashboard" })).toBeVisible();

    // Sign out revokes session
    await page.getByRole("button", { name: "Open sidebar" }).click();
    await page.getByRole("button", { name: "Sign Out" }).click();
    await expect(page).toHaveURL("/auth", { timeout: 15_000 });

    await page.goto("/dashboard");
    await expect(page).toHaveURL("/auth");
  });

  test("F23: validates mobile phone live and blocks empty or invalid submission", async ({
    page,
  }) => {
    let requestCount = 0;
    await page.route("**/api/auth/request-otp", (route) => {
      requestCount += 1;
      return route.continue();
    });

    await page.goto("/auth");
    const phoneInput = page.getByLabel("Mobile phone number");
    const submitBtn = page.getByRole("button", { name: "Send 6-Digit SMS Code" });
    await expect(phoneInput).toHaveAttribute("type", "tel");
    await expect(phoneInput).toHaveAttribute("inputmode", "tel");
    await expect(phoneInput).toHaveAttribute("required", "");

    // Empty state keeps submit button disabled
    await expect(submitBtn).toBeDisabled();
    expect(requestCount).toBe(0);

    // Partial/invalid typing shows inline validation message and keeps button disabled
    await phoneInput.fill("0801");
    await expect(page.getByText("Enter a valid mobile phone number")).toBeVisible();
    await expect(submitBtn).toBeDisabled();
    expect(requestCount).toBe(0);

    // Valid phone number with surrounding spaces clears message, enables submit, and trims on blur
    await phoneInput.fill("  0801 234 5678  ");
    await phoneInput.blur();
    await expect(phoneInput).toHaveValue("0801 234 5678");
    await expect(page.getByText("Enter a valid mobile phone number")).toBeHidden();
    await expect(phoneInput).toHaveAttribute("aria-invalid", "false");
    await expect(submitBtn).toBeEnabled();
  });

  test("F23: validates email live on Sign Up and saves email to database", async ({
    page,
    context,
  }) => {
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });
    let requestCount = 0;
    await page.route("**/api/auth/request-otp", (route) => {
      requestCount += 1;
      return route.continue();
    });

    const phone = makeTestPhone();
    const email = makeTestEmail();

    await page.goto("/auth");
    await page.getByRole("button", { name: "Sign Up" }).click();

    const emailInput = page.getByLabel("Email address");
    const submitBtn = page.getByRole("button", { name: "Send 6-Digit SMS Code" });
    await expect(emailInput).toHaveAttribute("type", "email");
    await expect(emailInput).toHaveAttribute("inputmode", "email");
    await expect(emailInput).toHaveAttribute("required", "");

    // Empty email keeps submit disabled even with a valid phone number
    await page.getByLabel("Mobile phone number").fill(phone);
    await expect(submitBtn).toBeDisabled();
    expect(requestCount).toBe(0);

    // Invalid email typing shows inline message and keeps submit disabled
    await emailInput.fill("bad@");
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(submitBtn).toBeDisabled();
    expect(requestCount).toBe(0);

    // Valid uppercase email with surrounding spaces hides message, trims on blur, and lowercases on submit
    await emailInput.fill(`  ${email.toUpperCase()}  `);
    await emailInput.blur();
    await expect(emailInput).toHaveValue(email.toUpperCase());
    await expect(page.getByText("Enter a valid email address")).toBeHidden();
    await expect(emailInput).toHaveAttribute("aria-invalid", "false");
    await expect(submitBtn).toBeEnabled();

    // Completing OTP verification persists email in Supabase User table
    await submitBtn.click();
    await expect(page.getByTestId("otp-expiry-timer")).toHaveText(/Expires in (2:00|1:5\d)\./);
    const verifyBtn = page.getByRole("button", { name: "Verify & Continue" });
    await expect(verifyBtn).toBeDisabled();
    const otpCode = (await page.getByTestId("dev-otp-code").textContent())?.trim() ?? "";
    await page.getByLabel("6-digit SMS code").fill(otpCode);
    await expect(verifyBtn).toBeEnabled();
    await verifyBtn.click();
    await expect(page).toHaveURL("/onboarding", { timeout: 15_000 });

    const meRes = await page.request.get("/api/auth/me");
    expect(meRes.status()).toBe(200);
    const meJson = (await meRes.json()) as { ok: boolean; user?: { email?: string | null } };
    expect(meJson.user?.email).toBe(email);
  });

  test("F23: persists mid-OTP step across reload with expiry & resend timers and clears on Change Phone", async ({
    page,
    context,
  }) => {
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });
    const phone = makeTestPhone();
    await page.goto("/auth");
    const sendBtn = page.getByRole("button", { name: "Send 6-Digit SMS Code" });
    await expect(async () => {
      await page.getByLabel("Mobile phone number").fill(phone);
      await expect(sendBtn).toBeEnabled();
    }).toPass();
    await sendBtn.click();

    await expect(page.getByTestId("otp-expiry-timer")).toHaveText(/Expires in (2:00|1:5\d)\./);
    await expect(page.getByRole("button", { name: /Resend in \d+s/ })).toBeDisabled();

    // Reload preserves the code step & target phone without storing the OTP code
    await page.reload();
    await expect(page.getByLabel("6-digit SMS code")).toBeVisible();
    await expect(page.getByText(phone)).toBeVisible();
    await expect(page.getByTestId("dev-otp-code")).toHaveCount(0);

    // Change Phone clears the persisted draft
    await page.getByRole("button", { name: "Change Phone" }).click();
    await expect(page.getByLabel("Mobile phone number")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Mobile phone number")).toBeVisible();
  });

  test("F23: enforces max 5 OTP sends per 15-minute window (6th returns 429)", async ({
    request,
  }) => {
    const phone = makeTestPhone();
    const testIp = makeTestIp();

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await request.post("/api/auth/request-otp", {
        headers: { "X-Forwarded-For": testIp },
        data: { phone },
      });
      expect(res.status(), `Expected 200 on OTP send #${attempt}`).toBe(200);
      expect(res.headers()["x-ratelimit-limit"]).toBe("20");
      const body = (await res.json()) as { expiresInSeconds?: number };
      expect(body.expiresInSeconds).toBe(120);
    }

    const sixth = await request.post("/api/auth/request-otp", {
      headers: { "X-Forwarded-For": testIp },
      data: { phone },
    });
    expect(sixth.status()).toBe(429);
    const payload = (await sixth.json()) as { ok: boolean; error: string };
    expect(payload.ok).toBe(false);
    expect(payload.error).toContain("15 minutes");
  });

  test("F23: enforces DB-backed IP rate limit (20/15m) with Retry-After and X-RateLimit headers", async ({
    request,
  }) => {
    const testIp = makeTestIp();

    const meRes = await request.get("/api/auth/me", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(meRes.headers()["x-ratelimit-limit"]).toBe("60");
    expect(meRes.headers()["x-ratelimit-remaining"]).toBe("59");
    expect(meRes.headers()["x-ratelimit-reset"]).toBeTruthy();

    for (let attempt = 1; attempt <= 20; attempt += 1) {
      // Invalid body still counts against IP bucket without sending SMS rows.
      const res = await request.post("/api/auth/request-otp", {
        headers: { "X-Forwarded-For": testIp },
        data: { phone: "bad" },
      });
      expect(res.status(), `Expected 400 validation failure on attempt #${attempt}`).toBe(400);
      expect(res.headers()["x-ratelimit-limit"]).toBe("20");
    }

    const blocked = await request.post("/api/auth/request-otp", {
      headers: { "X-Forwarded-For": testIp },
      data: { phone: "bad" },
    });
    expect(blocked.status()).toBe(429);
    expect(Number(blocked.headers()["retry-after"])).toBeGreaterThan(0);
    expect(blocked.headers()["x-ratelimit-remaining"]).toBe("0");
    const blockedJson = (await blocked.json()) as {
      ok: boolean;
      error: string;
      retryAfterSeconds?: number;
    };
    expect(blockedJson.ok).toBe(false);
    expect(blockedJson.retryAfterSeconds).toBeGreaterThan(0);
  });

  test("F23: blocks cross-origin auth requests, sets no-store, and invalidates prior OTP on resend", async ({
    request,
  }) => {
    const phone = makeTestPhone();
    const testIp = makeTestIp();

    const csrfRes = await request.post("/api/auth/request-otp", {
      headers: { Origin: "https://evil.example", "X-Forwarded-For": testIp },
      data: { phone },
    });
    expect(csrfRes.status()).toBe(403);
    expect(csrfRes.headers()["cache-control"]).toContain("no-store");

    const first = await request.post("/api/auth/request-otp", {
      headers: { "X-Forwarded-For": testIp },
      data: { phone },
    });
    expect(first.status()).toBe(200);
    expect(first.headers()["cache-control"]).toContain("no-store");
    const firstOtp = ((await first.json()) as { devOtp?: string }).devOtp ?? "";

    const second = await request.post("/api/auth/request-otp", {
      headers: { "X-Forwarded-For": testIp },
      data: { phone },
    });
    expect(second.status()).toBe(200);
    const secondOtp = ((await second.json()) as { devOtp?: string }).devOtp ?? "";

    if (firstOtp !== secondOtp) {
      const staleTry = await request.post("/api/auth/verify-otp", {
        headers: { "X-Forwarded-For": testIp },
        data: { phone, code: firstOtp },
      });
      expect(staleTry.status()).toBe(400);
    }

    const validTry = await request.post("/api/auth/verify-otp", {
      headers: { "X-Forwarded-For": testIp },
      data: { phone, code: secondOtp },
    });
    expect(validTry.status()).toBe(200);
    expect(validTry.headers()["cache-control"]).toContain("no-store");

    // Replaying the same OTP code must be rejected
    const replayTry = await request.post("/api/auth/verify-otp", {
      headers: { "X-Forwarded-For": testIp },
      data: { phone, code: secondOtp },
    });
    expect(replayTry.status()).toBe(400);
  });
});
