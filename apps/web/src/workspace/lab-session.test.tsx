// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { describeScene } from "../visualization/scene-text";
import { collectLabs, registeredLabs } from "../visualization/tool-registry";
import { createFrames, runCommand, startSession } from "./lab-session";
import { LabSession } from "./LabSession";

const counter = registeredLabs.get("command-state")!;

function Host({ onRun }: { onRun?: (command?: string) => void }) {
  const [session, setSession] = useState(() => startSession(counter));
  return (
    <LabSession
      lab={counter}
      session={session}
      onChange={(next, run) => {
        setSession(next);
        onRun?.(run?.source);
      }}
    />
  );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function run(command: string) {
  const input = screen.getByRole("textbox", { name: "Lệnh mô phỏng" });
  fireEvent.change(input, { target: { value: command } });
  fireEvent.submit(input.closest("form")!);
}

it("plays the new events one by one and stops at the newest", () => {
  render(<Host />);
  run("add 2 3");
  expect(screen.getByText("Bước 1 / 2")).toBeInTheDocument();
  act(() => void vi.advanceTimersByTime(700));
  expect(screen.getByText("Bước 2 / 2")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Phát" })).toBeInTheDocument();
});

it("scrubs to any step and shows the state the engine had there", () => {
  render(<Host />);
  run("add 2 3");
  act(() => void vi.advanceTimersByTime(700));
  fireEvent.change(screen.getByRole("slider", { name: "Kéo đến thời điểm" }), {
    target: { value: "1" },
  });
  expect(
    screen.getByRole("button", { name: /Bộ đếm = 2/ }),
  ).toBeInTheDocument();
  act(() => void vi.advanceTimersByTime(5000));
  expect(screen.getByText("Bước 1 / 2")).toBeInTheDocument();
});

it("explains a selected component at the current step", () => {
  render(<Host />);
  fireEvent.click(screen.getByRole("button", { name: /Bộ đếm = 0/ }));
  expect(
    screen.getByText(/Bộ đếm chỉ đổi khi nhận sự kiện/),
  ).toBeInTheDocument();
});

it("rejects two labs with the same id", () => {
  const tool = { id: "x", title: "x", order: 0, labs: [counter] };
  expect(() => collectLabs([tool, tool])).toThrow(/Duplicate lab id/);
});

it.each([...registeredLabs.values()].map((lab) => [lab.id, lab] as const))(
  "%s draws a consistent scene for every example",
  (_id, lab) => {
    let session = startSession(lab);
    for (const example of lab.examples)
      session = runCommand(lab, session, example);
    for (const frame of createFrames(lab, session)) {
      const scene = lab.scene(frame);
      const ids = scene.nodes.map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const { from, to } of scene.edges)
        expect(ids).toEqual(expect.arrayContaining([from, to]));
      for (const { path } of scene.flows)
        expect(ids).toEqual(expect.arrayContaining([...path]));
      expect(scene.narration).not.toBe("");
      expect(describeScene(scene).length).toBeGreaterThanOrEqual(ids.length);
    }
    expect(lab.lesson.quiz.options[lab.lesson.quiz.correct]).toBeDefined();
    expect(lab.lesson.sources.length).toBeGreaterThan(0);
    expect(lab.lesson.limits.length).toBeGreaterThan(0);
  },
);
