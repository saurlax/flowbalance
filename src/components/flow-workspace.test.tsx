import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import FlowWorkspace from "./flow-workspace";

describe("FlowWorkspace", () => {
  it("updates metrics when a strategy is selected", async () => {
    const user = userEvent.setup();
    render(<FlowWorkspace />);

    expect(screen.getByTestId("conflicts-value")).toHaveTextContent("6");
    await user.click(screen.getByRole("button", { name: /人车分流/ }));
    expect(screen.getByTestId("conflicts-value")).toHaveTextContent("3");
    expect(screen.getByText(/东侧入口调整为物料专用/)).toBeInTheDocument();
  });

  it("records a user question in the decision conversation", async () => {
    const user = userEvent.setup();
    render(<FlowWorkspace />);

    await user.type(screen.getByLabelText("询问智能参谋"), "为什么推荐这个方案？");
    await user.click(screen.getByRole("button", { name: "发送问题" }));

    expect(screen.getByText("为什么推荐这个方案？")).toBeInTheDocument();
    expect(screen.getByText(/已将你的问题加入本轮决策记录/)).toBeInTheDocument();
  });
});
