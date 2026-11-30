import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const publicDirectory = resolve(
  fileURLToPath(new URL("./public/", import.meta.url)),
);
const port = Number(process.env.PORT ?? 4173);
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

createServer(async (request, response) => {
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
