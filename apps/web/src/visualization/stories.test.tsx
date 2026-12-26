import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { KubernetesState } from "../tools/kubernetes/kubernetes-state";
import type { PostgresState } from "../tools/postgres/postgres-state";
import type { TcpState } from "../tools/tcp/tcp-state";
import {
  createFrames,
  runCommand,
  startSession,
  type Session,
} from "../workspace/lab-session";
import { StageContext } from "./picture-stage-context";
import { playStory, type PlayedScene } from "./story-frames";
import type { LabState, Moment, RegisteredLab } from "./tool-module";
import { registeredLabs } from "./tool-registry";

const labs = [...registeredLabs.values()].filter(({ story }) => story);

/** State at the end of a scene, or of one of its beats. */
const at = <State,>(played: readonly PlayedScene[], scene: string, beat = -1) =>
  played
    .find((item) => item.scene.name === scene)!
    .frames.filter(({ rests }) => rests)
    .at(beat)!.moment.state as unknown as State;

const OUTCOMES: Readonly<
  Record<string, (played: readonly PlayedScene[]) => void>
> = {
  "postgres-failover": (played) => {
    const jammed = at<PostgresState>(played, "Mạng nghẽn");
    expect(jammed.confirmed).toContain(4);
    expect(jammed.instances.map(({ rows }) => rows.includes(4))).toEqual([
      true,
      false,
      false,
    ]);
    expect(at<PostgresState>(played, "Mất điện").lost).toEqual([4]);
    const fixed = at<PostgresState>(played, "Cách sửa");
    expect(fixed.lost).toEqual([]);
    expect(fixed.instances[1]).toMatchObject({ role: "primary" });
    expect(fixed.confirmed).toContain(4);
  },
  "tcp-retransmission": (played) => {
    const gap = at<TcpState>(played, "Rơi một gói");
    expect(gap).toMatchObject({ expected: 2, held: [3, 4, 5], duplicates: 3 });
    const healed = at<TcpState>(played, "Gửi lại");
    expect(healed.expected).toBe(6);
    expect(healed.sent).toEqual({ 1: 1, 2: 2, 3: 1, 4: 1, 5: 1 });
    expect(at<TcpState>(played, "Đứt mạng", -2).rto).toBe(4);
    expect(at<TcpState>(played, "Đứt mạng").expected).toBe(7);
  },
  "kubernetes-self-healing": (played) => {
    const ready = (state: KubernetesState) =>
      state.pods.filter(
        ({ phase, node }) =>
          phase === "Running" &&
          state.nodes.some((item) => item.name === node && item.ready),
      ).length;
    const outage = played
      .find(({ scene }) => scene.name === "Mất điện")!
      .frames.map(({ moment }) =>
        ready(moment.state as unknown as KubernetesState),
      );
    expect(outage).toEqual([1, 0, 0, 1]);
    const three = played
      .find(({ scene }) => scene.name === "Ba bản")!
      .frames.map(({ moment }) =>
        ready(moment.state as unknown as KubernetesState),
      );
    expect(three).toEqual([3, 2, 2, 3]);
    expect(
      at<KubernetesState>(played, "Máy quay lại").pods.map(({ node }) => node),
    ).not.toContain("node-2");
  },
};

const sentences = (text: string) =>
  text.split(/[.!?…]["”]?(?=\s|$)/u).filter((part) => part.trim()).length;

function draw(lab: RegisteredLab, moment: Moment<LabState>, narrow: boolean) {
  const nodes = new Map(lab.scene(moment).nodes.map((node) => [node.id, node]));
  const { Picture } = lab.story!;
  return renderToStaticMarkup(
    <StageContext value={{ pace: 0, nodes, onSelect: () => undefined }}>
      <Picture moment={moment} narrow={narrow} />
    </StageContext>,
  );
}

function checkDrawing(markup: string) {
  expect(markup).not.toMatch(/NaN|undefined|Infinity/u);
  const sizes = [...markup.matchAll(/font-size="([\d.]+)"/gu)].map(([, size]) =>
    Number(size),
  );
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
}

it("checks the outcome of every story", () => {
  expect(Object.keys(OUTCOMES).sort()).toEqual(labs.map(({ id }) => id).sort());
});

describe.each(labs.map((lab) => [lab.id, lab] as const))("%s", (id, lab) => {
  const played = playStory(lab);
  const story = lab.story!;

  it("reaches its outcomes through the simulator", () => {
    OUTCOMES[id]!(played);
  });

  it("asks before it shows, and keeps every line short", () => {
    expect(story.question).toMatch(/\?$/u);
    expect(played.length).toBeGreaterThanOrEqual(3);
    expect(played.length).toBeLessThanOrEqual(5);
    const beats = played.flatMap(({ scene }) => scene.beats);
    const questions = beats.filter((beat) => beat.ask !== undefined);
    expect(questions.length).toBeGreaterThan(0);
    for (const beat of questions) {
      expect(beat.options!.length).toBeGreaterThan(1);
      expect(beat.options![beat.correct!]).toBeTruthy();
    }
    for (const { scene, frames } of played) {
      expect(scene.beats.length, scene.name).toBeGreaterThan(0);
      for (const { say } of frames) {
        expect(sentences(say), say).toBeLessThanOrEqual(2);
        expect(say.length, say).toBeLessThanOrEqual(125);
      }
    }
  });

  it("draws every step in both shapes", () => {
    for (const { frames } of played)
      for (const { moment } of frames)
        for (const narrow of [false, true])
          checkDrawing(draw(lab, moment, narrow));
    const cover = played[story.cover.scene]!.frames.at(story.cover.frame)!;
    checkDrawing(draw(lab, cover.moment, false));
  });

  it("draws whatever the example commands reach, with every part that offers a command", () => {
    let session: Session = startSession(lab);
    for (const command of lab.examples)
      session = runCommand(lab, session, command);
    for (const frame of createFrames(lab, session)) {
      if (story.fits && !story.fits(frame.state)) continue;
      for (const narrow of [false, true]) {
        const markup = draw(lab, frame, narrow);
        checkDrawing(markup);
        const drawn = [...markup.matchAll(/data-part="([^"]+)"/gu)].map(
          ([, part]) => part,
        );
        const missing = lab
          .scene(frame)
          .nodes.filter(({ actions }) => actions?.length)
          .map((node) => node.id)
          .filter((part) => !drawn.includes(part));
        expect(missing).toEqual([]);
      }
    }
  });
});
