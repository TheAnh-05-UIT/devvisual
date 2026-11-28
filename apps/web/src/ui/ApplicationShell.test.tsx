import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ApplicationShell } from "./ApplicationShell";

describe("application shell", () => {
  it("presents the Vietnamese learning paths as planned content", () => {
    render(<ApplicationShell />);

    expect(
      screen.getByRole("heading", { name: "Hiểu cách công nghệ vận hành" }),
    ).toBeVisible();
    expect(
      screen.getByRole("navigation", { name: "Điều hướng chính" }),
    ).toBeVisible();
    expect(screen.getAllByText("DỰ KIẾN")).toHaveLength(6);
    expect(screen.queryByText(/người học/)).not.toBeInTheDocument();
  });

  it("provides an accessible shortcut to the main content", async () => {
    const user = userEvent.setup();
    render(<ApplicationShell />);

    await user.click(
      screen.getByRole("link", { name: "Chuyển đến nội dung chính" }),
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });
});
