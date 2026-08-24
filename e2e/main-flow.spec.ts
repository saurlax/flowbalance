import { expect, test } from "@playwright/test";

test("creates a project and reaches every stage workspace", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/projects");
  await expect(
    page.getByRole("heading", { name: "施工流线项目" }),
  ).toBeVisible();

  const projectName = `端到端项目-${Date.now()}`;
  await page.getByLabel("新项目名称").fill(projectName);
  await page.getByRole("button", { name: "从标准模板创建" }).click();

  await expect(page.getByText(projectName).first()).toBeVisible();
  await expect(page.getByText("本机自动保存")).toBeVisible();

  for (const [label, path] of [
    ["图纸", "drawings"],
    ["分析记录", "analyses"],
    ["规范检查", "checks"],
    ["报告", "reports"],
    ["画布", "canvas"],
  ] as const) {
    await page.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${path}$`));
    if (path === "canvas") {
      await expect(page.getByTestId("project-canvas")).toBeVisible();
      await expect(page.getByTestId("canvas-findings")).toBeVisible();
    }
  }
  expect(pageErrors).toEqual([]);
});

test("global library routes render", async ({ page }) => {
  for (const [path, heading] of [
    ["/standards", "规范库"],
    ["/templates", "项目模板"],
    ["/settings", "应用设置"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
});
