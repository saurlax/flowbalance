import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import FlowWorkspace from "./flow-workspace";

vi.mock("next/dynamic", () => ({
  default: () => function CanvasMock({ strategy }: { strategy: string }) {
    return <div data-testid="canvas-findings">{strategy === "separated" ? "无交叉冲突" : "1 个问题"}</div>;
  },
}));

describe("FlowWorkspace", () => {
  it("updates canvas findings when a strategy is selected", async () => {
    const user = userEvent.setup();
    render(<FlowWorkspace />);

    expect(screen.getByTestId("canvas-findings")).toHaveTextContent("1 个问题");
    await user.click(screen.getByRole("tab", { name: /人车分流/ }));
    expect(screen.getByTestId("canvas-findings")).toHaveTextContent("无交叉冲突");
  });

  it("submits a user question to the decision conversation", async () => {
    const user = userEvent.setup();
    render(<FlowWorkspace />);

    await user.type(screen.getByLabelText("询问智能参谋"), "为什么推荐这个方案？");
    await user.click(screen.getByRole("button", { name: "发送问题" }));

    expect(screen.getByText("为什么推荐这个方案？")).toBeInTheDocument();
  });
});
