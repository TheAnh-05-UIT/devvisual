import { expect, it } from "vitest";
import { initialHttps, runHttps, type HttpsState } from "./https-state";

const CURL = "curl https://shop.test/";
function play(...commands: string[]) {
  let state: HttpsState = initialHttps;
  return commands.map((command, index) => {
    const result = runHttps(state, command, index);
    state = result.nextState;
    return result;
  });
}
const tried = (result: ReturnType<typeof runHttps>) =>
  result.events
    .filter(({ type }) => type === "https.backend.tried")
    .map(({ payload }) => payload.name);

it("finishes TLS before HTTP and takes the backends in turn", () => {
  const results = play(CURL, CURL, CURL, CURL);
  const types = results[0]!.events.map(({ type }) => type);
  expect(types.indexOf("https.tls.finished")).toBeLessThan(
    types.indexOf("https.request.sent"),
  );
  expect(results.map(tried)).toEqual([["web1"], ["web2"], ["web3"], ["web1"]]);
});

it("hides one dead backend and skips it for ten seconds", () => {
  const [, first, second, , third, , fourth] = play(
    "docker stop web1",
    CURL,
    "docker start web1",
    CURL,
    CURL,
    "wait 10s",
    CURL,
  );
  expect(tried(first!)).toEqual(["web1", "web2"]);
  expect(first!.stdout).toBe("Xin chào từ web2");
  expect(second!.stdout).toBe("web1");
  expect(tried(third!)).toEqual(["web2"]);
  expect(tried(fourth!)).toEqual(["web3"]);
});

// Checked against nginx 1.27 with a shared zone and three closed ports.
it("answers 502 at once while every backend is skipped", () => {
  const results = play(
    "docker stop web1",
    "docker stop web2",
    "docker stop web3",
    CURL,
    CURL,
    "docker logs nginx",
    "wait 10s",
    CURL,
  );
  expect(tried(results[3]!)).toEqual(["web1", "web2", "web3"]);
  expect(results[3]!.stdout).toContain("502 Bad Gateway");
  expect(tried(results[4]!)).toEqual([]);
  expect(results[5]!.stdout).toContain("no live upstreams");
  expect(tried(results[7]!)).toHaveLength(3);
});

it("keeps the expired certificate until nginx reloads the renewed file", () => {
  const [, expired, , forgotten, , fixed] = play(
    "cert expire",
    CURL,
    "certbot renew",
    CURL,
    "nginx -s reload",
    CURL,
  );
  for (const result of [expired!, forgotten!]) {
    expect(result).toMatchObject({
      status: "failed",
      error: { code: "https.certificate_expired" },
    });
    expect(tried(result)).toEqual([]);
  }
  expect(fixed!.status).toBe("succeeded");
});

it("redirects plain HTTP and names an option it does not know", () => {
  const [redirect, unknown] = play(
    "curl -i http://shop.test/",
    "curl -L https://shop.test/",
  );
  expect(redirect!.stdout).toContain("Location: https://shop.test/");
  expect(unknown).toMatchObject({ status: "failed" });
  expect(unknown?.status === "failed" && unknown.error.message).toContain("-L");
});
