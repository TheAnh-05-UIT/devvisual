import { describe, expect, it } from "vitest";
import { registeredLabs } from "../visualization/tool-registry";
import { runCommand, startSession } from "./lab-session";

// The example buttons of a lab, pressed from left to right, tell its story:
// something breaks, the learner sees the effect, and then repairs it. Each row
// is a command of the story and what it must print, in the order of the buttons.
type Beat = readonly [command: string, output: string | RegExp];

const run = "docker run -d --name demo busybox:1.37.0 sleep 600";
const select = 'psql -c "SELECT id FROM orders"';
const curl = "curl https://shop.test/";
const server = "ping 203.0.113.80";
const nc = "nc -v 192.0.2.10 80";

const STORIES: Readonly<Record<string, readonly Beat[]>> = {
  "command-state": [["show", "Giá trị: 5"]],
  "event-playback": [["show", "Giá trị: 16"]],
  "linux-paths": [
    ["cat hint", "No such file or directory"],
    ["cat .hint", "Dùng ls -A"],
    ["cat README.txt", "No such file or directory"],
    ["cat ../README.txt", "Đây là tệp văn bản"],
  ],
  "linux-files": [
    ["rmdir work/day", "Directory not empty"],
    ["rm work/day/note.txt", ""],
    ["rmdir work/day", /^$/],
  ],
  "linux-permissions": [
    ["chmod 600 shared.txt", "Operation not permitted"],
    ["cat private.txt", "Tệp của người học"],
    ["chmod 044 private.txt", ""],
    ["cat private.txt", "Permission denied"],
    ["chmod 600 private.txt", ""],
    ["cat private.txt", "Tệp của người học"],
  ],
  "linux-processes": [
    ["kill -TERM 1", "Operation not permitted"],
    ["ps -e", "101 T lesson-worker"],
    ["kill -CONT 101", ""],
    ["ps -e", /^(?![^]*lesson-worker)[^]*lesson-timer/],
  ],
  "git-staging": [
    ["git status --short", "MM README.md"],
    ['git commit -m "Lưu bản đã chọn"', "c02"],
    ["git status --short", " M README.md"],
    ['git commit -m "Lưu bản mới hơn"', "c03"],
    ["git status --short", /^$/],
  ],
  "git-branches": [
    ["git merge topic", "CONFLICT (content): Merge conflict in README.md"],
    ["git status", "You have unmerged paths"],
    ['git commit -m "Gộp topic"', "c04"],
    ["git log --oneline", /c04[^]*c03[^]*c02[^]*c01/],
  ],
  "docker-lifecycle": [
    ["docker ps -a", "Exited (137)"],
    [run, "is already in use"],
    ["docker rm demo", "demo"],
    [run, "c02"],
    ["docker ps", /c02.*Up/],
  ],
  "docker-resources": [
    ["probe container client web", "cùng nối với mạng lab"],
    ["probe container client web", "TCP 80 · web"],
    ["probe host 8080", "chưa có ánh xạ"],
    ["probe host 8080", "web:80"],
    ["docker rm writer", "writer"],
    ["note read reader", "Chào Docker"],
  ],
  "network-request": [
    ["request http://missing.test/", "NXDOMAIN"],
    ["request http://learn.test/missing", "404 Not Found"],
    ["request http://learn.test/", "200 OK"],
  ],
  "dns-resolution": [
    ["dig www.example.com", "203.0.113.10"],
    ["dig www.example.com", "203.0.113.10"],
    ["dig @ns1.example.com www.example.com", "203.0.113.20"],
    ["dig www.example.com", "203.0.113.20"],
    ["dig shop.example.com", "status: NXDOMAIN"],
    ["zone set shop 203.0.113.30 60", ""],
    ["dig shop.example.com", "status: NXDOMAIN"],
    ["wait 5m", ""],
    ["dig shop.example.com", "203.0.113.30"],
    ["dig www.example.com", "status: SERVFAIL"],
    ["ns1 start", ""],
    ["dig www.example.com", "status: NOERROR"],
  ],
  "subnet-planning": [
    ["subnet create dev 10.0.0.32/27", "chồng lên subnet app"],
    ["ping web cache", "1 received"],
    ["ping web db", "Destination Host Unreachable"],
    ["ping web db", "1 received"],
    ["ping web db", "câu trả lời không về được"],
    ["ping web db", "1 received"],
  ],
  "network-routing": [
    ["ip route del default", ""],
    [server, "Network is unreachable"],
    [server, "1 received"],
    ["iptables -P FORWARD DROP", ""],
    [server, "100% packet loss"],
    ["iptables -P FORWARD ACCEPT", ""],
    [server, "1 received"],
  ],
  "tcp-retransmission": [
    ["send 5", "Đã xác nhận đủ 10 đoạn"],
    ["send 5", "Còn chờ ACK từ đoạn 15"],
    ["wait 1s", "Đã xác nhận đủ 15 đoạn"],
    ["wait 7s", "Sẽ gửi lại sau 8 giây"],
    ["wait 8s", "Đã xác nhận đủ 18 đoạn"],
    [nc, "Connection refused"],
    [nc, "succeeded"],
  ],
  "https-load-balancer": [
    ["docker stop web2", "web2"],
    [curl, "Xin chào từ web3"],
    ["docker logs nginx", "http://web2:80/"],
    [curl, "Xin chào từ web2"],
    ["cert expire", ""],
    [curl, "certificate has expired"],
    ["certbot renew", "success"],
    [curl, "certificate has expired"],
    ["nginx -s reload", ""],
    [curl, "Xin chào từ"],
  ],
  "docker-compose": [
    ["probe api db", "Kết nối được"],
    ["docker compose stop db", "Stopped"],
    ["probe api db", "db không chạy"],
    ["probe api db", "Kết nối được"],
    ["docker compose up -d", "dependency failed to start"],
    ["docker compose up -d", "Container web-1  Started"],
    ["docker compose ps", "Up (healthy)"],
  ],
  "kubernetes-self-healing": [
    ["kubectl get pods -o wide", /Terminating[^]*Running/],
    ["curl http://web", "Xin chào từ"],
    [
      "kubectl rollout status deployment/web",
      'deployment "web" successfully rolled out',
    ],
    ["kubectl rollout status deployment/web", "Waiting for deployment"],
    ["kubectl get pods", "ImagePullBackOff"],
    ["curl http://web", "shop:2.0"],
    ["kubectl get pods", /^(?![^]*ImagePullBackOff)[^]*Running/],
  ],
  "cicd-pipeline": [
    ["gh run view", "X test"],
    ["gh run view --log-failed", "AssertionError"],
    ["gh run rerun --failed", "Requested rerun"],
    ["bug fix test", ""],
    ["approve production", "c4 đã lên production"],
  ],
  "postgres-failover": [
    ["lag on", ""],
    ["poweroff db1", "Mất đơn hàng: 3"],
    [select, /1\n\s+2\n\(2 rows\)/],
    ["patronictl edit-config -s synchronous_mode=true --force", "changed"],
    ["lag on", ""],
    ["poweroff db2", "Không mất đơn hàng nào"],
    [select, /4\n\(3 rows\)/],
  ],
  "terraform-plan": [
    ["terraform plan", "0 to add, 1 to change, 0 to destroy"],
    ["console delete server", ""],
    ["terraform plan", "1 to add, 0 to change, 0 to destroy"],
    ["terraform apply -auto-approve", "1 added"],
    ["terraform plan", "3 to add, 0 to change, 3 to destroy"],
    ["terraform plan", "No changes"],
  ],
  "prometheus-alerts": [
    ["wait 2m", "HighCPU: firing"],
    ["wait 30s", "HighCPU: inactive"],
    ["rule add InstanceDown", "up == 0"],
    ["exporter stop", ""],
    ["wait 2m", "InstanceDown: firing"],
    ["promtool query instant http://localhost:9090 up", "=> 0"],
    ["exporter start", ""],
    ["wait 1m", /^(?![^]*firing)/],
  ],
};

it("has a story for every lab", () => {
  expect(Object.keys(STORIES).sort()).toEqual(
    [...registeredLabs.keys()].sort(),
  );
});

describe.each(Object.entries(STORIES))("%s", (id, story) => {
  const lab = registeredLabs.get(id)!;

  function play() {
    let session = startSession(lab);
    return lab.examples.map((command) => {
      const { last, ...next } = runCommand(lab, session, command);
      session = next;
      const { result } = last;
      const error = result.status === "failed" ? result.error.message : "";
      return {
        command,
        ok: result.status === "succeeded",
        output: [result.stdout, result.stderr, error]
          .filter(Boolean)
          .join("\n"),
        kept: session.runs.length,
      };
    });
  }

  it("tells its story when the examples run from left to right", () => {
    const steps = play();
    // The last matching steps are taken, so an earlier healthy run of the same
    // command may come before the story starts.
    let from = steps.length;
    for (const [command, output] of [...story].reverse()) {
      const at = steps
        .slice(0, from)
        .map((step) => step.command)
        .lastIndexOf(command);
      expect(at, `${command} is missing before step ${from + 1}`).not.toBe(-1);
      if (typeof output === "string")
        expect(steps[at]!.output, `step ${at + 1}`).toContain(output);
      else expect(steps[at]!.output, `step ${at + 1}`).toMatch(output);
      from = at;
    }
  });

  it("ends repaired and stays short enough to replay", () => {
    const steps = play();
    expect(steps.at(-1)!.ok).toBe(true);
    expect(steps.at(-1)!.kept).toBe(steps.length);
  });
});
