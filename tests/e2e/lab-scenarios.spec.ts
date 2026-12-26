import { expect, test } from "@playwright/test";

// One healthy run and one common failure for every lab. Each row gives the
// commands (newest output last), the card to look at afterwards and a line of the command output.
type Scenario = readonly [
  name: string,
  commands: readonly string[],
  card: RegExp,
  output: string | RegExp,
];
const curl = "curl https://shop.test/";
const insert = 'psql -c "INSERT INTO orders DEFAULT VALUES"';
const nc = "nc -v 192.0.2.10 80";
const LABS: Readonly<Record<string, readonly [Scenario, Scenario]>> = {
  "network-routing": [
    [
      "reaches the Internet",
      ["ping 203.0.113.80"],
      /^Máy của bạn, /,
      "1 received",
    ],
    [
      "loses packets in the firewall",
      ["iptables -P FORWARD DROP", "ping 203.0.113.80"],
      /^Router, /,
      "100% packet loss",
    ],
  ],
  "dns-resolution": [
    [
      "walks the tree of names",
      ["dig www.example.com"],
      /^Máy bạn, 203\.0\.113\.10/,
      "status: NOERROR",
    ],
    [
      "serves an old address from the cache",
      [
        "dig www.example.com",
        "zone set www 203.0.113.20",
        "dig www.example.com",
      ],
      /^Resolver, Đang nhớ bản cũ/,
      "203.0.113.10",
    ],
  ],
  "subnet-planning": [
    ["crosses the router", ["ping web db"], /^db, 10\.0\.0\.70/, "ttl=63"],
    [
      "breaks one target with a wrong mask",
      ["host web 10.0.0.10/24", "ping web db"],
      /^web, 10\.0\.0\.10\/24/,
      "Destination Host Unreachable",
    ],
  ],
  "tcp-retransmission": [
    [
      "delivers every segment",
      [nc, "send 5"],
      /^Máy chủ web, Đã đọc 5 đoạn/,
      "Đã xác nhận đủ 5 đoạn",
    ],
    [
      "recovers from a lost segment",
      [nc, "drop 2", "send 5", "ss -ti"],
      /^Máy chủ web, Đã đọc 5 đoạn/,
      "retrans:0/1",
    ],
  ],
  "https-load-balancer": [
    ["answers through nginx", [curl], /^web1, /, "Xin chào từ web1"],
    [
      "refuses an expired certificate",
      ["cert expire", curl],
      /^nginx, Chứng chỉ hết hạn/,
      "certificate has expired",
    ],
  ],
  "kubernetes-self-healing": [
    [
      "runs three pods",
      ["kubectl apply -f web.yaml"],
      /^Deployment web, /,
      "deployment.apps/web created",
    ],
    [
      "keeps serving while a rollout fails",
      [
        "kubectl apply -f web.yaml",
        "kubectl set image deployment/web web=shop:9.9",
        "kubectl rollout status deployment/web",
      ],
      /Lỗi tải image/,
      "Waiting for deployment",
    ],
  ],
  "cicd-pipeline": [
    [
      "ships after an approval",
      ["git push", "approve production"],
      /^production, /,
      "đã lên production",
    ],
    [
      "stops at a failing test",
      ["bug add test", "git push", "gh run view --log-failed"],
      /^test, Hỏng/,
      "AssertionError",
    ],
  ],
  "postgres-failover": [
    ["stores an order", [insert], /^db1, /, "INSERT 0 1"],
    [
      "loses an order with asynchronous replication",
      ["lag on", insert, "poweroff db1"],
      /^db2, /,
      "Mất đơn hàng: 3",
    ],
  ],
  "terraform-plan": [
    [
      "creates the resources",
      ["terraform apply -auto-approve"],
      /^i-3, /,
      "3 added, 0 changed, 0 destroyed",
    ],
    [
      "warns before it replaces a server",
      [
        "terraform apply -auto-approve",
        "edit server.ami=ami-v2",
        "terraform plan",
      ],
      /xóa rồi tạo lại/,
      "must be replaced",
    ],
  ],
  "prometheus-alerts": [
    [
      "sends one message for a long overload",
      ["load 95", "wait 2m"],
      /^Người trực, 1 tin nhắn/,
      "HighCPU: firing",
    ],
    [
      "loses the alert together with the metrics",
      ["load 95", "wait 2m", "exporter stop", "wait 30s"],
      /^Prometheus, Mất số liệu/,
      "HighCPU: inactive",
    ],
  ],
  "docker-compose": [
    ["starts in order", ["docker compose up -d"], /^web, /, "Started"],
    [
      "stops when a dependency is unhealthy",
      ["health fail db", "docker compose up -d"],
      /^db, /,
      "dependency failed to start",
    ],
  ],
  "docker-lifecycle": [
    [
      "runs a container",
      ["docker run -d --name demo busybox:1.37.0 sleep 600", "docker ps"],
      /^demo, /,
      "CONTAINER ID",
    ],
    [
      "keeps the name of a stopped container",
      [
        "docker run -d --name demo busybox:1.37.0 sleep 600",
        "docker stop demo",
        "docker run -d --name demo busybox:1.37.0 sleep 600",
      ],
      /^demo, Đã dừng/,
      "is already in use",
    ],
  ],
  "docker-resources": [
    [
      "publishes a port",
      [
        "docker network create lab",
        "docker run -d --name web --network lab -p 127.0.0.1:8080:80 busybox:1.37.0 httpd -f -p 80",
        "probe host 8080",
      ],
      /^web, /,
      "127.0.0.1:8080",
    ],
    [
      "cannot find a name on another network",
      [
        "docker network create lab",
        "docker run -d --name web --network lab busybox:1.37.0 httpd -f -p 80",
        "docker run -d --name client busybox:1.37.0 httpd -f -p 80",
        "probe container client web",
      ],
      /^client, /,
      "cùng nối với mạng lab",
    ],
  ],
};

test.use({ reducedMotion: "reduce", viewport: { width: 1250, height: 590 } });

for (const [id, count, output] of [
  ["postgres-failover", 13, "(3 rows)"],
  ["git-branches", 15, "c04 Gộp topic"],
] as const)
  test(`${id} plays its story through the example buttons`, async ({
    page,
  }) => {
    await page.goto(`/workspace/${id}?mode=practice`);
    const examples = page.locator(".lab-examples button");
    await expect(examples).toHaveCount(count);
    const results = page
      .getByRole("list", { name: "Kết quả lệnh" })
      .getByRole("listitem");
    for (let index = 0; index < count; index += 1) {
      // The row moves along, so the next command never hides.
      await expect(examples.nth(index)).toBeInViewport({ ratio: 0.5 });
      await examples.nth(index).click();
      await page.keyboard.press("Enter");
      await expect(results).toHaveCount(index + 1);
    }
    await expect(results.last()).toContainText(output);
  });

for (const [id, scenarios] of Object.entries(LABS))
  for (const [name, commands, card, output] of scenarios)
    test(`${id} ${name}`, async ({ page }) => {
      await page.goto(`/workspace/${id}?mode=practice`);
      const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
      const results = page.getByRole("list", { name: "Kết quả lệnh" });
      for (const [index, line] of commands.entries()) {
        await input.fill(line);
        await input.press("Enter");
        await expect(results.getByRole("listitem")).toHaveCount(index + 1);
      }
      await expect(results.getByRole("listitem").last()).toContainText(output);
      await expect(
        page
          .getByRole("region", { name: "Sơ đồ hệ thống" })
          .getByRole("button", { name: card })
          .first(),
      ).toBeVisible();
    });
