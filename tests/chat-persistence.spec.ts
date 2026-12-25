import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestIp(): string {
  return `10.20.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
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

test.describe("Chat persistence & history", () => {
  test("blocks unauthenticated thread reads with 401 and no-store", async ({ request }) => {
    const res = await request.get("/api/ai/threads");
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-ratelimit-limit"]).toBe("60");
  });

  test("enforces cross-user ownership isolation on threads (404)", async ({ browser }) => {
    const ip1 = makeTestIp();
    const ip2 = makeTestIp();
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();

    try {
      await signInApi(ctx1.request, ip1);
      await signInApi(ctx2.request, ip2);

      // Uses a deterministic safety response so this DB test runs fast with zero LLM flakiness.
      const createRes = await ctx1.request.post("/api/ai/chat", {
        headers: { "X-Forwarded-For": ip1 },
        data: { message: "How much paraquat should I spray on my maize plot?" },
      });
      expect(createRes.status()).toBe(200);
      const created = (await createRes.json()) as {
        ok: boolean;
        threadId?: string;
        threadTitle?: string;
      };
      expect(created.ok).toBe(true);
      expect(created.threadId).toBeTruthy();

      const ownerGet = await ctx1.request.get(
        `/api/ai/threads?threadId=${encodeURIComponent(created.threadId!)}`,
        { headers: { "X-Forwarded-For": ip1 } },
      );
      expect(ownerGet.status()).toBe(200);
      const ownerJson = (await ownerGet.json()) as {
        ok: boolean;
        messages?: Array<{ role: string; content: string }>;
      };
      expect(ownerJson.messages?.length).toBe(2);
      expect(ownerJson.messages?.[0]?.role).toBe("user");
      expect(ownerJson.messages?.[1]?.role).toBe("assistant");

      // Second user cannot read or append to the first user's thread.
      const intruderGet = await ctx2.request.get(
        `/api/ai/threads?threadId=${encodeURIComponent(created.threadId!)}`,
        { headers: { "X-Forwarded-For": ip2 } },
      );
      expect(intruderGet.status()).toBe(404);

      const intruderPost = await ctx2.request.post("/api/ai/chat", {
        headers: { "X-Forwarded-For": ip2 },
        data: {
          threadId: created.threadId,
          message: "Trying to append to someone else's chat",
        },
      });
      expect(intruderPost.status()).toBe(404);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test("restores saved chat history in the dashboard after reload and supports New Chat", async ({
    page,
    context,
  }) => {
    test.setTimeout(45_000);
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
    await page.getByLabel("6-digit SMS code").fill(otpCode);
    await page.getByRole("button", { name: "Verify & Continue" }).click();
    await expect(page).toHaveURL("/onboarding", { timeout: 15_000 });

    const continueBtn = page.getByRole("button", { name: "Continue to FarmPulse" });
    await expect(async () => {
      await page.getByLabel("Your name").fill("Amina Bello");
      await page.getByLabel("State").fill("Kaduna");
      await page.getByLabel("Local Government Area (LGA)").fill("Zaria");
      await expect(continueBtn).toBeEnabled();
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    const prompt = "Can I use a fungicide on my tomato leaves?";
    const chatInput = page.getByRole("textbox", { name: "Ask FarmPulse AI" });
    const sendChatBtn = page.getByRole("button", { name: "Send" });
    await expect(async () => {
      await chatInput.fill(prompt);
      await expect(sendChatBtn).toBeEnabled();
    }).toPass();
    await sendChatBtn.click();

    await expect(
      page.getByRole("button", { name: "I am 18 or older — Show instructions" }),
    ).toBeVisible({ timeout: 15_000 });

    // Reloading restores both the conversation messages and the sidebar history entry.
    await page.reload();
    await expect(page.getByTestId("chat-user-message")).toContainText(prompt, { timeout: 15_000 });
    await expect(
      page.getByRole("button", { name: "I am 18 or older — Show instructions" }),
    ).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "Open sidebar" }).click();
    const mobileSidebar = page.getByRole("complementary", { name: "Mobile left sidebar" });
    await expect(mobileSidebar.getByLabel("Chat history")).toContainText("Can I use a fungicide");

    // New Chat clears the active thread cleanly.
    await mobileSidebar.getByRole("button", { name: "+ New Chat" }).click();
    await expect(page.getByTestId("chat-user-message")).toHaveCount(0);
  });
});
