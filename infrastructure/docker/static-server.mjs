import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, request as httpRequest } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const publicDirectory = resolve(
  fileURLToPath(new URL("./public/", import.meta.url)),
);
const port = Number(process.env.PORT ?? 4173);
// Set in Docker Compose. Without it, /api answers 404 and the site still works.
const apiOrigin = process.env.API_ORIGIN
  ? new URL(process.env.API_ORIGIN)
  : undefined;
const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".webp", "image/webp"],
]);

function forwardToApi(request, response) {
  const upstream = httpRequest(
    {
      hostname: apiOrigin.hostname,
      port: apiOrigin.port || 80,
      method: request.method,
      path: request.url,
      headers: {
        ...request.headers,
        host: apiOrigin.host,
        "x-forwarded-for": [
          request.headers["x-forwarded-for"],
          request.socket.remoteAddress,
        ]
          .filter(Boolean)
          .join(", "),
      },
      timeout: 15_000,
    },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  upstream.on("timeout", () => upstream.destroy(new Error("timeout")));
  upstream.on("error", () => {
    if (response.headersSent) response.destroy();
    else
      response
        .writeHead(503, { "Content-Type": "application/json; charset=utf-8" })
        .end('{"code":"sharing_unavailable","message":"The API is down."}');
  });
  response.on("close", () => upstream.destroy());
  request.pipe(upstream);
}

createServer(async (request, response) => {
  if (apiOrigin && request.url?.startsWith("/api/")) {
    forwardToApi(request, response);
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  let requestedPath;
  try {
    requestedPath = decodeURIComponent(
      new URL(request.url ?? "/", "http://localhost").pathname,
    );
  } catch {
    response.writeHead(400).end();
    return;
  }

  const candidate = resolve(join(publicDirectory, `.${requestedPath}`));
  if (
    candidate !== publicDirectory &&
    !candidate.startsWith(`${publicDirectory}${sep}`)
  ) {
    response.writeHead(404).end();
    return;
  }

  let filePath =
    candidate === publicDirectory
      ? join(publicDirectory, "index.html")
      : candidate;
  try {
    if (!(await stat(filePath)).isFile()) throw new Error("Not a file");
  } catch {
    if (
      extname(requestedPath) ||
      requestedPath === "/api" ||
      requestedPath.startsWith("/api/")
    ) {
      response.writeHead(404).end();
      return;
    }
    filePath = join(publicDirectory, "index.html");
  }

  response.writeHead(200, {
    "Content-Type":
      contentTypes.get(extname(filePath)) ?? "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.on("error", (error) => response.destroy(error));
  response.on("close", () => stream.destroy());
  stream.pipe(response);
}).listen(port, process.env.HOST ?? "0.0.0.0");
