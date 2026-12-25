import { describe, expect, it } from "vitest";
import { COMPOSE_SAMPLES } from "./compose-samples";
import { parseCompose } from "./parse-compose";

const of = (source: string, severity: "error" | "warning" | "ignored") =>
  parseCompose(source).diagnostics.filter((item) => item.severity === severity);
const service = (body: string, rest = "") =>
  `services:\n  web:\n    image: nginx\n${body}${rest}`;

describe("reading a valid file", () => {
  it("reads services, networks, volumes, ports and dependencies", () => {
    const { project, diagnostics } = parseCompose(COMPOSE_SAMPLES[0]!.source);
    expect(diagnostics).toEqual([]);
    const [web, api, db] = project!.services;
    expect(web).toMatchObject({
      name: "web",
      line: 2,
      image: "nginx:1.27",
      ports: [{ host: 8080, container: 80, ip: null, protocol: "tcp" }],
      dependsOn: [{ service: "api", condition: "service_started" }],
    });
    expect(api!.networks).toEqual(["frontend", "backend"]);
    expect(api!.dependsOn[0]!.condition).toBe("service_healthy");
    expect(db).toMatchObject({
      healthcheck: true,
      mounts: [{ volume: "db-data", target: "/var/lib/postgresql/data" }],
    });
  });

  it("joins services without networks to the default network", () => {
    const { project } = parseCompose(service(""));
    expect(project!.services[0]!.networks).toEqual(["default"]);
    expect(project!.networks).toEqual([{ name: "default", external: false }]);
  });

  it.each([
    ['"3000"', { host: null, container: 3000 }],
    ["3000", { host: null, container: 3000 }],
    ['"8080:80"', { host: 8080, container: 80 }],
    ['"127.0.0.1:8080:80"', { ip: "127.0.0.1", host: 8080, container: 80 }],
    ['"127.0.0.1::80"', { ip: "127.0.0.1", host: null, container: 80 }],
    ['"[::1]:8080:80"', { ip: "[::1]", host: 8080, container: 80 }],
    ['"53:53/udp"', { host: 53, container: 53, protocol: "udp" }],
    ["{ target: 80, published: 8080 }", { host: 8080, container: 80 }],
  ])("reads the port %s", (text, expected) => {
    const { project } = parseCompose(service(`    ports:\n      - ${text}\n`));
    expect(project!.services[0]!.ports[0]).toMatchObject(expected);
  });

  it("tells named volumes from bind mounts, also on Windows paths", () => {
    const { project } = parseCompose(
      service(
        "    volumes:\n      - ./src:/app:ro\n      - C:\\data:/data\n      - /cache\n      - store:/store\n",
        "volumes:\n  store:\n",
      ),
    );
    expect(project!.services[0]!.mounts).toEqual([
      { volume: null, path: "./src", target: "/app", readOnly: true },
      { volume: null, path: "C:\\data", target: "/data", readOnly: false },
      { volume: null, path: null, target: "/cache", readOnly: false },
      { volume: "store", path: null, target: "/store", readOnly: false },
    ]);
  });

  it("resolves anchors, merge keys and x- extensions", () => {
    const { project, diagnostics } = parseCompose(
      `x-base: &base\n  image: node:22\n  ports: ["1:1"]\nservices:\n  a:\n    <<: *base\n    ports: ["2:2"]\n`,
    );
    expect(diagnostics).toEqual([]);
    expect(project!.services[0]).toMatchObject({
      image: "node:22",
      ports: [{ host: 2 }],
    });
  });

  it("fills in variable defaults and warns about unknown variables", () => {
    const source = service(
      '    ports:\n      - "${PORT:-8080}:80"\n    volumes:\n      - "./a${DIR}:/a"\n',
    );
    const { project } = parseCompose(source);
    expect(project!.services[0]!.ports[0]!.host).toBe(8080);
    expect(of(source, "warning")).toEqual([
      expect.objectContaining({
        line: 7,
        message: expect.stringMatching(/DIR/),
      }),
    ]);
  });
});

describe("errors point at a line and suggest a fix", () => {
  it.each([
    ["a tab", "services:\n\tweb:\n", 2, /tab/],
    ["a duplicate key", service("    image: b\n"), 4, /hai lần/],
    [
      "a misspelled key",
      service("    port:\n      - 80\n"),
      4,
      /"port"/,
      /"ports"/,
    ],
    [
      "a misspelled service",
      service("    depends_on: [ap]\n  api:\n    image: x\n"),
      4,
      /"ap"/,
      /"api"/,
    ],
    [
      "an undeclared network",
      service("    networks: [back]\n"),
      4,
      /"back"/,
      /networks/,
    ],
    [
      "an undeclared volume",
      service("    volumes:\n      - data:/x\n"),
      5,
      /"data"/,
      /\.\/data/,
    ],
    ["a bad port", service("    ports:\n      - 80a:80\n"), 5, /80a/],
    [
      "a port out of range",
      service("    ports:\n      - 99999:80\n"),
      5,
      /99999/,
    ],
    ["a missing image", "services:\n  web:\n    ports: [80]\n", 2, /image/],
    ["an empty service", "services:\n  web:\n", 2, /chưa có nội dung/],
    ["a self dependency", service("    depends_on: [web]\n"), 4, /chính nó/],
    [
      "a wrong condition",
      service(
        "    depends_on:\n      api:\n        condition: healthy\n  api:\n    image: x\n",
      ),
      6,
      /healthy/,
    ],
    ["a wrong type", service("    ports: 80\n"), 4, /danh sách/],
    ["no services", "networks:\n  a:\n", 1, /service/],
    ["an empty file", "", 1, /trống/],
    ["a service at the top level", "web:\n  image: x\n", 1, /cấp ngoài cùng/],
    [
      "an unsafe service name",
      "services:\n  constructor:\n    image: x\n",
      2,
      /constructor/,
    ],
  ] as const)("%s", (_name, source, line, message, fix?: RegExp) => {
    const errors = of(source, "error");
    const match = errors.find((item) => message.test(item.message));
    expect(match, JSON.stringify(errors)).toBeDefined();
    expect(match!.line).toBe(line);
    if (fix) expect(match!.fix).toMatch(fix);
    expect(parseCompose(source).project).toBeNull();
  });

  it("reports a dependency cycle with its path", () => {
    const source = `services:\n  a:\n    image: x\n    depends_on: [b]\n  b:\n    image: x\n    depends_on: [a]\n`;
    expect(of(source, "error")[0]).toMatchObject({
      line: 4,
      message: expect.stringContaining("a → b → a"),
    });
  });

  it("reports host ports used twice, but not on separate addresses", () => {
    const two = (a: string, b: string) =>
      `services:\n  a:\n    image: x\n    ports: ["${a}"]\n  b:\n    image: x\n    ports: ["${b}"]\n`;
    expect(of(two("80:80", "80:90"), "error")[0]).toMatchObject({ line: 7 });
    expect(of(two("127.0.0.1:80:80", "80:90"), "error")).toHaveLength(1);
    expect(of(two("127.0.0.1:80:1", "127.0.0.2:80:1"), "error")).toEqual([]);
    expect(of(two("80:80", "80:80/udp"), "error")).toEqual([]);
  });

  it("finds every planted mistake of the broken sample", () => {
    expect(
      of(COMPOSE_SAMPLES[2]!.source, "error").map(({ line }) => line),
    ).toEqual([4, 7, 13, 15, 16]);
  });

  it("refuses files that are too large", () => {
    expect(of("#".repeat(65 * 1024), "error")).toHaveLength(1);
    const many = Array.from(
      { length: 17 },
      (_, i) => `  s${i}:\n    image: x\n`,
    );
    expect(of(`services:\n${many.join("")}`, "error")[0]!.message).toMatch(
      /17/,
    );
  });
});

describe("unsupported syntax", () => {
  it("names each valid key that is left out", () => {
    const source = service(
      "    environment:\n      A: secret-value\n    deploy:\n      replicas: 3\n    ports:\n      - 3000-3005:3000-3005\n",
      "secrets:\n  s:\n",
    );
    const ignored = of(source, "ignored");
    expect(ignored.map(({ line }) => line)).toEqual([4, 6, 9, 10]);
    expect(JSON.stringify(ignored)).not.toContain("secret-value");
    expect(parseCompose(source).project).not.toBeNull();
  });

  it("warns when a condition can never be seen", () => {
    const source = service(
      "    depends_on:\n      db:\n        condition: service_healthy\n  db:\n    image: x\n",
    );
    expect(of(source, "warning")[0]!.message).toMatch(/healthcheck/);
  });
});

it("never throws on damaged input", () => {
  const { source } = COMPOSE_SAMPLES[0]!;
  for (let index = 0; index < source.length; index += 7) {
    expect(() => parseCompose(source.slice(0, index))).not.toThrow();
    expect(() =>
      parseCompose(source.slice(0, index) + "{[*&" + source.slice(index)),
    ).not.toThrow();
  }
  expect(() => parseCompose("a: &a\n  <<: *a\nservices: *a\n")).not.toThrow();
});
