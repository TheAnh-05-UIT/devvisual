export type ComposeSample = Readonly<{
  id: string;
  title: string;
  source: string;
}>;

export const COMPOSE_SAMPLES: readonly ComposeSample[] = [
  {
    id: "web-api-db",
    title: "Web, API và cơ sở dữ liệu",
    source: `services:
  web:
    image: nginx:1.27
    ports:
      - "8080:80"
    networks: [frontend]
    depends_on:
      - api

  api:
    image: ghcr.io/example/api:1.0
    networks: [frontend, backend]
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:17
    networks: [backend]
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]

networks:
  frontend:
  backend:

volumes:
  db-data:
`,
  },
  {
    id: "migration",
    title: "Chạy migration trước API",
    source: `services:
  api:
    image: ghcr.io/example/api:1.0
    ports:
      - "3000:3000"
    depends_on:
      migrate:
        condition: service_completed_successfully
      cache:
        condition: service_started

  migrate:
    image: ghcr.io/example/api:1.0
    depends_on:
      db:
        condition: service_healthy

  db:
    image: postgres:17
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]

  cache:
    image: redis:7

volumes:
  db-data:
`,
  },
  {
    id: "broken",
    title: "File có lỗi để tự sửa",
    source: `services:
  web:
    image: nginx:1.27
    port:
      - "8080:80"
    depends_on:
      - apii

  api:
    image: ghcr.io/example/api:1.0
    ports:
      - "8080:3000"
    networks: [backend]

  admin:
    ports:
      - "8080:4000"
`,
  },
];
