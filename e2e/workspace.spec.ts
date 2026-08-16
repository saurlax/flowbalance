import { expect, test } from "@playwright/test";

test("compares a safer flow strategy and asks the agent", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "施工总平面流线推演" })).toBeVisible();
  await page.getByRole("button", { name: /人车分流/ }).click();
  await expect(page.getByTestId("conflicts-value")).toHaveText("3");
  await expect(page.getByText(/东侧入口调整为物料专用/).first()).toBeVisible();

  await page.getByLabel("询问智能参谋").fill("这个方案为什么更安全？");
  await page.getByRole("button", { name: "发送问题" }).click();
  await expect(page.getByText("这个方案为什么更安全？")).toBeVisible();
});
