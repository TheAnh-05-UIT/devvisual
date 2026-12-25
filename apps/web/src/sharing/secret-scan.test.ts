import { expect, it } from "vitest";
import { findSecrets } from "./secret-scan";

it.each([
  "POSTGRES_PASSWORD: hunter2",
  "- MYSQL_ROOT_PASSWORD=hunter2",
  'API_KEY: "abc123"',
  "DB_PASSWORD: ${DB_PASSWORD:-hunter2}",
  "auth_token: abc # comment",
  "{ SECRET: abc }",
  "DATABASE_URL: postgres://app:hunter2@db:5432/app",
  "-----BEGIN RSA PRIVATE KEY-----",
  `key: AKIA${"A".repeat(16)}`,
  `x: ghp_${"a1".repeat(18)}`,
  "value: q8Zr4Lm1Xc7Vb2Nk9Pw3Ty6Us5Ad0Fg8Hj",
])("flags %s without repeating the value", (line) => {
  const [finding] = findSecrets(`services:\n  ${line}`);
  expect(finding?.line).toBe(2);
  expect(finding?.reason).not.toMatch(/hunter2|abc|AKIA|ghp_|q8Zr/);
});

it.each([
  "POSTGRES_PASSWORD: ${DB_PASSWORD}",
  "POSTGRES_PASSWORD: ${DB_PASSWORD:?missing}",
  "POSTGRES_PASSWORD_FILE: /run/secrets/db",
  "DATABASE_URL: postgres://app:${DB_PASSWORD}@db:5432/app",
  "secrets:",
  "password:",
  "USE_TOKEN: true",
  "image: postgres:17",
  `image: nginx@sha256:${"a1b2c3d4".repeat(8)}`,
  "docker compose stop db",
])("accepts %s", (line) => {
  expect(findSecrets(line)).toEqual([]);
});
