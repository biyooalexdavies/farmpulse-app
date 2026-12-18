import { expect, test } from "@playwright/test";

const AUTH_ROUTES = [
  { path: "/login", heading: "Login to FarmPulse" },
  { path: "/signup", heading: "Create your FarmPulse account" },
  { path: "/forgot-password", heading: "Forgot your password?" },
  { path: "/reset-password", heading: "Reset your password" },
] as const;

test.describe("Auth pages & navigation links (360x800)", () => {
  for (const route of AUTH_ROUTES) {
    test(`${route.path} renders cleanly with zero horizontal overflow`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { name: route.heading })).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);
    });
  }

  test("navigation links connect Login, Sign Up, Forgot Password, Reset Password, and Home", async ({
    page,
  }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("link", { name: "Continue to Dashboard (Preview)" }),
    ).toHaveAttribute("href", "/dashboard");

    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL("/forgot-password");

    await page.getByRole("button", { name: "Send Reset Link" }).click();
    await expect(page.getByText("Reset instructions prepared.")).toBeVisible();

    await page.getByRole("link", { name: "Go to Reset Password" }).click();
    await expect(page).toHaveURL("/reset-password");

    await page.getByRole("link", { name: "Back to Login" }).click();
    await expect(page).toHaveURL("/login");

    await page.getByRole("link", { name: "Sign Up" }).click();
    await expect(page).toHaveURL("/signup");
    await expect(
      page.getByRole("link", { name: "Continue to Dashboard (Preview)" }),
    ).toHaveAttribute("href", "/dashboard");

    await page.getByRole("link", { name: "Login" }).click();
    await expect(page).toHaveURL("/login");

    await page.getByRole("link", { name: "Back to Home" }).click();
    await expect(page).toHaveURL("/");
  });
});
