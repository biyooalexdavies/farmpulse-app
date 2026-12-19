import { expect, test } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

test.describe("F23: Phone Number OTP Registration & Session Security", () => {
  test("F23: new user completes OTP login, onboarding, session persistence, and logout on 360x800", async ({
    page,
  }) => {
    const phone = makeTestPhone();
    await page.goto("/auth");
    await page.getByLabel("Mobile phone number").fill(phone);
    await page.getByRole("button", { name: "Send 6-Digit SMS Code" }).click();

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

    await page.getByLabel("Your name").fill("Chidinma Okafor");
    await page.getByLabel("State").fill("Ogun");
    await page.getByLabel("Local Government Area (LGA)").fill("Abeokuta South");
    await page.getByRole("button", { name: "Continue to FarmPulse" }).click();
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

  test("F23: enforces max 5 OTP sends per 15-minute window (6th returns 429)", async ({
    request,
  }) => {
    const phone = makeTestPhone();

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await request.post("/api/auth/request-otp", {
        data: { phone },
      });
      expect(res.status(), `Expected 200 on OTP send #${attempt}`).toBe(200);
    }

    const sixth = await request.post("/api/auth/request-otp", {
      data: { phone },
    });
    expect(sixth.status()).toBe(429);
    const payload = (await sixth.json()) as { ok: boolean; error: string };
    expect(payload.ok).toBe(false);
    expect(payload.error).toContain("15 minutes");
  });
});
