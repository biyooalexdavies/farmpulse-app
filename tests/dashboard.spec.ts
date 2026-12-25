import { expect, test } from "@playwright/test";

const PUBLIC_ROUTES = ["/", "/auth"] as const;

function makeTestIp(): string {
  return `10.21.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `dashboard-${suffix}@example.com`;
}

test.describe("Dashboard shell & full route verification (360x800)", () => {
  test("all public routes return 200 with zero horizontal overflow", async ({ page }) => {
    for (const route of PUBLIC_ROUTES) {
      const response = await page.goto(route);
      expect(response?.status(), `Expected HTTP 200 for ${route}`).toBe(200);

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow, `Expected zero horizontal overflow on ${route}`).toBe(false);
    }
  });

  test("unauthenticated /dashboard redirects to /auth", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/auth");
  });

  test("authenticated dashboard has collapsible mobile sidebar, empty main area, and bottom chat input", async ({
    page,
    context,
  }) => {
    test.setTimeout(45_000);
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });
    await page.route("**/api/ai/threads*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, threads: [] }),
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
      await nameInput.fill("Musa Test");
      await stateInput.fill("");
      await stateInput.fill("Kaduna");
      await lgaInput.fill("");
      await lgaInput.fill("Zaria");
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    const mainArea = page.getByRole("main", { name: "Dashboard main content" });
    await expect(mainArea).toBeVisible();
    await expect(mainArea).toBeEmpty();

    const chatInput = page.getByRole("textbox", { name: "Ask FarmPulse AI" });
    const sendButton = page.getByRole("button", { name: "Send" });
    await expect(chatInput).toBeVisible();
    await expect(sendButton).toBeVisible();

    let ageConfirmedSeen = false;
    await page.route("**/api/ai/chat", async (route) => {
      const payload = route.request().postDataJSON() as {
        message: string;
        ageConfirmed18Plus?: boolean;
      };
      if (payload.message.includes("fungicide") && !payload.ageConfirmed18Plus) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            requiresAgeConfirmation: true,
            reply: "Confirm you are 18 or older to view chemical instructions.",
          }),
        });
        return;
      }
      if (payload.message.includes("fungicide") && payload.ageConfirmed18Plus) {
        ageConfirmedSeen = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            reply:
              "1. Check the product label first.\n\nSafety notice: Wear gloves and face cover.",
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          reply: "1. Water your maize gently after planting.\n2. Check soil moisture in 3 days.",
        }),
      });
    });

    await expect(async () => {
      await chatInput.fill("Planted maize today");
      await expect(sendButton).toBeEnabled();
    }).toPass();
    await sendButton.click();
    await expect(chatInput).toHaveValue("");
    await expect(page.getByTestId("chat-user-message")).toContainText("Planted maize today");
    await expect(page.getByTestId("chat-assistant-message")).toContainText(
      "Water your maize gently after planting.",
    );

    // Chemical prompt triggers 18+ confirmation button and re-sends with confirmation
    await chatInput.fill("Can I spray fungicide on my tomatoes?");
    await sendButton.click();
    const confirmBtn = page.getByRole("button", { name: "I am 18 or older — Show instructions" });
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();
    await expect(page.getByText("Safety notice: Wear gloves and face cover.")).toBeVisible();
    expect(ageConfirmedSeen).toBe(true);

    const chatOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(chatOverflow).toBe(false);

    await page.getByRole("button", { name: "Open sidebar" }).click();
    await expect(page.getByRole("navigation", { name: "Dashboard sidebar" })).toBeVisible();

    await page.getByRole("button", { name: "Sign Out" }).click();
    await expect(page).toHaveURL("/auth", { timeout: 15_000 });
  });
});
