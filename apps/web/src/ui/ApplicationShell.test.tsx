// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
// The page loads these two late. Loading them here keeps the wait out of the test.
import "../story/LabCards";
import { registeredLabs } from "../visualization/tool-registry";
import { ApplicationShell } from "./ApplicationShell";
import "./HomeDemo";

describe("application shell", () => {
  beforeEach(() => {
    render(
      <MemoryRouter>
        <ApplicationShell />
      </MemoryRouter>,
    );
  });

  it("opens on the question of a lab, ready to run", async () => {
    const lab = registeredLabs.get("postgres-failover")!;
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      lab.story!.question,
    );
    expect(screen.getByText(/bên trong công cụ DevOps/)).toBeVisible();
    expect(
      await screen.findByRole("button", { name: "Thử ngay" }),
    ).toBeVisible();
  });

  it("offers other questions, the articles and the courses", async () => {
    expect(
      screen.getByRole("navigation", { name: "Điều hướng chính" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Khám phá khóa học" }),
    ).toHaveAttribute("href", "/courses");
    expect(
      await screen.findByRole("link", { name: /Xóa container, dữ liệu/ }),
    ).toHaveAttribute("href", "/workspace/docker-resources");
    expect(screen.queryByText(/người học/)).not.toBeInTheDocument();
  });

  it("provides an accessible shortcut to the main content", async () => {
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("link", { name: "Chuyển đến nội dung chính" }),
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });
});
