import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CicdState } from "../tools/cicd/cicd-state";
import type { ComposeState } from "../tools/compose/compose-state";
import type { DnsState } from "../tools/dns/dns-state";
import type { DockerState } from "../tools/docker/docker-state";
import type { GitRepository } from "../tools/git/git-repository";
import type { HttpsState } from "../tools/https/https-state";
import type { KubernetesState } from "../tools/kubernetes/kubernetes-state";
import type { FilesystemState } from "../tools/linux/linux-filesystem/filesystem";
import type { LinuxSystem } from "../tools/linux/linux-system/linux-system";
import type { MonitoringState } from "../tools/monitoring/monitoring-state";
import type { NetworkState } from "../tools/network/network-request";
import type { PostgresState } from "../tools/postgres/postgres-state";
import type { RoutingState } from "../tools/routing/routing-state";
import type { SubnetState } from "../tools/subnet/subnet-state";
import type { TcpState } from "../tools/tcp/tcp-state";
import type { TerraformState } from "../tools/terraform/terraform-state";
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
  "dns-resolution": (played) => {
    const [old, fresh] = ["203.0.113.10", "203.0.113.20"];
    const moved = at<DnsState>(played, "Đổi địa chỉ");
    expect(moved.records.www!.ip).toBe(fresh);
    expect(moved.heard.customer).toBe(old);
    expect(at<DnsState>(played, "Hai người", 1).heard).toEqual({
      customer: old,
      owner: fresh,
    });
    expect(at<DnsState>(played, "Hai người").heard.customer).toBe(fresh);
    const fixed = at<DnsState>(played, "Cách sửa");
    expect(fixed.clock).toBe(60);
    expect(fixed.heard.customer).toBe(fresh);
  },
  "subnet-planning": (played) => {
    expect(at<SubnetState>(played, "Hàng xóm").last).toBe("ok");
    const wrong = at<SubnetState>(played, "Khai nhầm");
    expect(wrong.hosts.web.prefix).toBe(24);
    expect(wrong.last).toBe("ok");
    expect(at<SubnetState>(played, "Gọi sang db").last).toBe("lost");
    expect(at<SubnetState>(played, "Cách sửa").last).toBe("ok");
  },
  "docker-lifecycle": (played) => {
    const names = (state: DockerState) =>
      state.containers.map(({ name }) => name);
    const removed = at<DockerState>(played, "Xóa hộp", 1);
    expect(removed.images).toHaveLength(1);
    expect(names(removed)).toEqual(["web"]);
    expect(at<DockerState>(played, "Xóa hộp").containers.at(-1)).toMatchObject({
      name: "demo",
      id: "c03",
    });
    expect(at<DockerState>(played, "Xóa khuôn", 1).images).toHaveLength(1);
    expect(at<DockerState>(played, "Xóa khuôn")).toMatchObject({
      images: [],
      containers: [],
    });
  },
  "docker-resources": (played) => {
    const [first] = at<DockerState>(played, "Ghi trong hộp").containers;
    expect(first).toMatchObject({ ownNote: "Mua sữa", status: "running" });
    const [second] = at<DockerState>(played, "Thay hộp").containers;
    expect(second!.name).toBe(first!.name);
    expect(second!.ownNote).toBeUndefined();
    expect(at<DockerState>(played, "Ổ riêng")).toMatchObject({
      containers: [],
      notesVolume: { text: "Mua sữa" },
    });
    expect(at<DockerState>(played, "Hộp mới").notesVolume).toEqual({
      text: "Mua sữa",
    });
  },
  "docker-compose": (played) => {
    expect(at<ComposeState>(played, "API chết").containers).toMatchObject({
      db: "healthy",
      api: "crashed",
    });
    expect(at<ComposeState>(played, "Chờ đèn xanh").containers).toEqual({
      db: "healthy",
      api: "running",
      web: "running",
    });
    expect(at<ComposeState>(played, "Cái giá", 1).containers).toEqual({
      db: "unhealthy",
      api: "created",
      web: "created",
    });
    expect(at<ComposeState>(played, "Cái giá").containers.web).toBe("running");
  },
  "git-staging": (played) => {
    const late = at<GitRepository>(played, "Thiếu bản mới");
    expect(late.commits.at(-1)!.files["README.md"]).toBe("Mở cửa 10h");
    expect(late.workingTree["README.md"]).toBe("Mở cửa 11h");
    const fixed = at<GitRepository>(played, "Cách sửa");
    expect(fixed.commits.at(-1)!.files["README.md"]).toBe("Mở cửa 11h");
  },
  "git-branches": (played) => {
    const clash = at<GitRepository>(played, "Đụng nhau");
    expect(clash.merge?.conflicts).toEqual([
      { path: "README.md", status: "UU" },
    ]);
    expect(clash.commits).toHaveLength(3);
    const merged = at<GitRepository>(played, "Tự chọn");
    expect(merged.commits.at(-1)).toMatchObject({
      parents: ["c03", "c02"],
      files: { "README.md": "Mở 8h" },
    });
    expect(at<GitRepository>(played, "Khác chỗ")).toMatchObject({
      merge: null,
      workingTree: { "README.md": "Mở 9h", "notes.txt": "Nghỉ T2" },
    });
  },
  "https-load-balancer": (played) => {
    expect(at<HttpsState>(played, "Hết hạn").tls).toBe("rejected");
    expect(at<HttpsState>(played, "Đã gia hạn")).toMatchObject({
      certificateFile: "valid",
      certificate: "expired",
      tls: "rejected",
    });
    expect(at<HttpsState>(played, "Cách sửa")).toMatchObject({
      certificate: "valid",
      answer: "200 OK",
    });
  },
  "linux-paths": (played) => {
    const failed = (scene: string, beat: number) =>
      played
        .find((item) => item.scene.name === scene)!
        .frames.filter(({ rests }) => rests)
        .at(beat)!.moment.run?.result.status === "failed";
    expect(failed("Thấy file", -1)).toBe(false);
    expect(failed("Không thấy", -1)).toBe(true);
    expect(failed("Chỉ đường", 1)).toBe(false);
    expect(failed("Chỉ đường", 2)).toBe(false);
    expect(failed("Máy khác", 2)).toBe(true);
    expect(failed("Máy khác", 3)).toBe(false);
    expect(at<FilesystemState>(played, "Máy khác").cwd).toBe(
      "/home/lan/projects",
    );
  },
  "linux-files": (played) => {
    const [day, note] = ["/home/learner/work/day", "/home/learner/README.txt"];
    expect(
      at<FilesystemState>(played, "Không xóa được").entries[day],
    ).toBeDefined();
    const cleared = at<FilesystemState>(played, "Cách sửa");
    expect(cleared.entries[day]).toBeUndefined();
    expect(cleared.entries["/home/learner/work"]).toBeDefined();
    expect(
      at<FilesystemState>(played, "Lỡ tay", 1).entries[note],
    ).toBeUndefined();
    expect(at<FilesystemState>(played, "Lỡ tay").entries[note]).toBeDefined();
  },
  "linux-permissions": (played) => {
    const results = played.flatMap(({ frames }) =>
      frames.flatMap(({ moment, command }) =>
        moment.run ? [[command, moment.run.result.status]] : [],
      ),
    );
    expect(results).toEqual([
      ["cat private.txt", "succeeded"],
      ["cat private.txt", "failed"],
      ["cat private.txt", "succeeded"],
      ["cat shared.txt", "succeeded"],
      ["chmod 600 shared.txt", "failed"],
    ]);
    expect(
      at<LinuxSystem>(played, "Cách sửa").files["/home/learner/private.txt"],
    ).toMatchObject({ mode: 0o640 });
  },
  "linux-processes": (played) => {
    const pids = (state: LinuxSystem) => state.processes.map(({ pid }) => pid);
    expect(pids(at<LinuxSystem>(played, "Tắt được"))).toEqual([1, 101]);
    expect(
      at<LinuxSystem>(played, "Không chịu tắt").processes[1],
    ).toMatchObject({ pid: 101, stopped: true, pendingTermination: true });
    expect(pids(at<LinuxSystem>(played, "Cách sửa"))).toEqual([1, 102]);
    expect(pids(at<LinuxSystem>(played, "Mạnh tay"))).toEqual([1, 102]);
  },
  "cicd-pipeline": (played) => {
    expect(at<CicdState>(played, "Trót lọt").production).toBe(2);
    expect(at<CicdState>(played, "Code lỗi")).toMatchObject({
      production: 2,
      staging: 2,
      jobs: { lint: "success", test: "failure", build: "skipped" },
    });
    expect(at<CicdState>(played, "Chạy lại").jobs.test).toBe("failure");
    expect(at<CicdState>(played, "Cách sửa").production).toBe(4);
  },
  "terraform-plan": (played) => {
    const server = (scene: string) =>
      at<TerraformState>(played, scene).cloud.server;
    expect(server("Dựng máy")).toMatchObject({ serial: 3 });
    expect(server("Sửa nhẹ")).toEqual({
      serial: 3,
      attributes: { instance_type: "t3.small", ami: "ami-v1" },
    });
    const replaced = played
      .find(({ scene }) => scene.name === "Thay máy")!
      .frames.map(
        ({ moment }) =>
          (moment.state as unknown as TerraformState).cloud.server?.serial,
      );
    expect(replaced).toEqual([3, 3, 3, undefined, 4]);
    expect(
      at<TerraformState>(played, "Dừng kịp", 1).plan?.map(
        ({ action }) => action,
      ),
    ).toEqual(["replace", "replace", "replace"]);
    expect(at<TerraformState>(played, "Dừng kịp").plan).toEqual([]);
  },
  "prometheus-alerts": (played) => {
    const loud = at<MonitoringState>(played, "Quá tải");
    expect(loud.inbox).toBe(1);
    expect(loud.alerts.HighCPU.firingSince).not.toBeNull();
    const dead = at<MonitoringState>(played, "Máy chết");
    expect(dead.exporter).toBe(false);
    expect(dead.alerts.HighCPU.firingSince).toBeNull();
    const fixed = at<MonitoringState>(played, "Cách sửa");
    expect(fixed.alerts.InstanceDown.firingSince).not.toBeNull();
    expect(fixed.inbox).toBe(2);
    expect(at<MonitoringState>(played, "Cái giá")).toMatchObject({
      inbox: 0,
      alerts: { InstanceDown: { pendingSince: null, firingSince: null } },
    });
  },
  "network-request": (played) => {
    expect(at<NetworkState>(played, "Vào được").http).toBe(200);
    expect(at<NetworkState>(played, "Sai tên")).toMatchObject({
      dns: "nxdomain",
      tcp: "idle",
    });
    expect(at<NetworkState>(played, "Không ai nghe")).toMatchObject({
      dns: "resolved",
      tcp: "refused",
      http: "idle",
    });
    expect(at<NetworkState>(played, "Sai trang", 1)).toMatchObject({
      tcp: "established",
      http: 404,
    });
    expect(at<NetworkState>(played, "Sai trang").http).toBe(200);
  },
  "network-routing": (played) => {
    expect(at<RoutingState>(played, "Mất dòng", 1).last).toBe("lost");
    expect(at<RoutingState>(played, "Mất dòng").last).toBe("ok");
    expect(at<RoutingState>(played, "Cách sửa")).toMatchObject({
      defaultRoute: true,
      last: "ok",
    });
    expect(at<RoutingState>(played, "Bị chặn")).toMatchObject({
      defaultRoute: true,
      last: "lost",
    });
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

  it("calls a line a command only when people type it", () => {
    const lines = played.flatMap(({ frames }) =>
      frames.filter(({ command }) => command),
    );
    for (const { command, source } of lines)
      expect([command, source === "Lệnh thật"]).toEqual([
        command,
        /^(sudo )?[a-z][\w.-]*( |$)/u.test(command) &&
          !/^\w+ = |^www {2}/u.test(command),
      ]);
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
