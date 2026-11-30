# syntax=docker/dockerfile:1.7
FROM node:22.23.5-alpine AS web-build
RUN npm install --global pnpm@10.12.4
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/web/package.json apps/web/package.json
COPY packages/simulation-core/package.json packages/simulation-core/package.json
RUN pnpm install --frozen-lockfile
COPY apps/web apps/web
COPY packages/simulation-core packages/simulation-core
RUN pnpm --filter @devvisual/simulation-core build && pnpm --filter @devvisual/web build

FROM node:22.23.5-alpine AS web-runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S -g 10001 devvisual && adduser -S -D -H -u 10001 -G devvisual devvisual
COPY --from=web-build --chown=devvisual:devvisual /workspace/apps/web/dist ./public
COPY --chown=devvisual:devvisual infrastructure/docker/static-server.mjs ./static-server.mjs
USER 10001:10001
ENV PORT=4173
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT ?? 4173) + '/').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "static-server.mjs"]

FROM python:3.14.3-slim AS api-build
WORKDIR /app
RUN pip install --no-cache-dir uv==0.11.8
COPY apps/api/pyproject.toml apps/api/uv.lock ./
COPY apps/api/src ./src
RUN uv sync --locked --no-dev --no-editable

FROM python:3.14.3-slim AS api-runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN groupadd --system --gid 10001 devvisual && useradd --system --uid 10001 --gid 10001 --no-create-home devvisual
COPY --from=api-build /app/.venv ./.venv
ENV PATH="/app/.venv/bin:$PATH"
USER 10001:10001
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=2)"
CMD ["uvicorn", "devvisual_api.main:app", "--host", "0.0.0.0", "--port", "8000"]
