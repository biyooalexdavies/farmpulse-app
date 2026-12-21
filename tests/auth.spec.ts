import { expect, test } from "@playwright/test";

const REMOVED_AUTH_ROUTES = ["/login", "/signup", "/forgot-password", "/reset-password"] as const;

test.describe("Single /auth page & conditional forms (360x800)", () => {
  test("/auth renders all auth forms conditionally while URL stays at /auth", async ({ page }) => {
    const authUrl = "http://127.0.0.1:3000/auth";
    const response = await page.goto("/auth");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Login to FarmPulse" })).toBeVisible();
    await expect(page).toHaveTitle("Login | FarmPulse");

    const checkOverflow = async (label: string) => {
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Expected zero horizontal overflow on ${label}`).toBe(false);
    };

    await checkOverflow("login");

    await page.getByRole("button", { name: "Trouble signing in?" }).click();
    await expect(page).toHaveURL(authUrl);
    await expect(page.getByRole("heading", { name: "Forgot your password?" })).toBeVisible();
    await expect(page).toHaveTitle("Forgot Password | FarmPulse");
    await checkOverflow("forgot-password");

    await page.getByLabel("Phone number or email").fill("0801 234 5678");
    await page.getByRole("button", { name: "Send Reset Link" }).click();
    await expect(page.getByText("Reset instructions prepared for 0801 234 5678.")).toBeVisible();

    await page.getByRole("button", { name: "Go to Reset Password" }).click();
    await expect(page).toHaveURL(authUrl);
    await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
    await expect(page).toHaveTitle("Reset Password | FarmPulse");
    await checkOverflow("reset-password");

    // Validates password length & match with accessible error state
    const newPasswordInput = page.getByLabel("New password", { exact: true });
    const confirmPasswordInput = page.getByLabel("Confirm new password", { exact: true });
    await newPasswordInput.fill("short");
    await confirmPasswordInput.fill("short");
    await page.getByRole("button", { name: "Update Password" }).click();
    await expect(page.getByText("at least 8 characters")).toBeVisible();
    await expect(newPasswordInput).toHaveAttribute("aria-invalid", "true");

    await newPasswordInput.fill("StrongPass123");
    await confirmPasswordInput.fill("Mismatch123");
    await page.getByRole("button", { name: "Update Password" }).click();
    await expect(page.getByText("Passwords do not match.")).toBeVisible();

    await confirmPasswordInput.fill("StrongPass123");
    await page.getByRole("button", { name: "Update Password" }).click();
    await expect(page.getByText("Preview complete.")).toBeVisible();

    await page.getByRole("button", { name: "Back to Login" }).click();
    await expect(page).toHaveURL(authUrl);
    await expect(page.getByRole("heading", { name: "Login to FarmPulse" })).toBeVisible();
    await expect(page).toHaveTitle("Login | FarmPulse");

    await page.getByRole("button", { name: "Sign Up" }).click();
    await expect(page).toHaveURL(authUrl);
    await expect(
      page.getByRole("heading", { name: "Create your FarmPulse account" }),
    ).toBeVisible();
    await expect(page).toHaveTitle("Sign Up | FarmPulse");
    await checkOverflow("signup");

    await page.getByRole("button", { name: "Login" }).click();
    await expect(page).toHaveURL(authUrl);
    await expect(page.getByRole("heading", { name: "Login to FarmPulse" })).toBeVisible();

    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL("/");
  });

  test("individual auth sub-routes do not exist", async ({ request }) => {
    for (const route of REMOVED_AUTH_ROUTES) {
      const response = await request.get(route);
      expect(response.status(), `Expected 404 for removed route ${route}`).toBe(404);
    }
  });
});
