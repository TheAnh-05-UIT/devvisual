# syntax=docker/dockerfile:1.7@sha256:a57df69d0ea827fb7266491f2813635de6f17269be881f696fbfdf2d83dda33e
FROM node:22.23.5-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS web-base

FROM web-base AS web-build
RUN corepack enable pnpm
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY packages/simulation-core/package.json packages/simulation-core/package.json
RUN pnpm install --frozen-lockfile
COPY apps/web apps/web
COPY packages/simulation-core packages/simulation-core
RUN pnpm --filter @devvisual/simulation-core build && pnpm --filter @devvisual/web build

FROM alpine:3.24.4@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS web-runtime
ENV NODE_ENV=production
WORKDIR /app
# Minimum versions, not exact ones: Alpine deletes a package version once it is replaced.
RUN apk add --no-cache --upgrade "libstdc++>=15.2.0-r5" "libcrypto3>=3.5.9-r2" "libssl3>=3.5.9-r2" "zlib>=1.4-r0" \
    && addgroup -S -g 10001 devvisual && adduser -S -D -H -u 10001 -G devvisual devvisual
COPY --from=web-base /usr/local/bin/node /usr/local/bin/node
COPY --from=web-base /usr/local/LICENSE /usr/local/share/licenses/node/LICENSE
COPY --from=web-build --chown=devvisual:devvisual /workspace/apps/web/dist ./public
COPY --chown=devvisual:devvisual infrastructure/docker/static-server.mjs ./static-server.mjs
USER 10001:10001
ENV PORT=4173
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT ?? 4173) + '/').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "static-server.mjs"]

FROM python:3.14.10-slim@sha256:f57c4c23b985d95deea5bc5249e2f9c8a512b4cc9d5d3fd31900cbd2f5f0a604 AS api-base
# Take the current security fixes and fail if they are older than the reviewed ones.
RUN sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources \
    && apt-get update \
    && apt-get install -y --no-install-recommends --only-upgrade libzstd1 passwd \
    && dpkg --compare-versions "$(dpkg-query -W -f '${Version}' libzstd1)" ge 1.5.7+dfsg-1+deb13u1 \
    && dpkg --compare-versions "$(dpkg-query -W -f '${Version}' passwd)" ge 1:4.17.4-2+deb13u1 \
    && rm -rf /var/lib/apt/lists/*

FROM api-base AS api-build
WORKDIR /app
COPY --from=ghcr.io/astral-sh/uv:0.13.10@sha256:a3ea1357342c1a4bf9a0c53a3deb1b55379aefa037338d8113d5771efa01774f /uv /usr/local/bin/uv
COPY apps/api/pyproject.toml apps/api/uv.lock ./
COPY apps/api/src ./src
RUN uv sync --locked --no-dev --no-editable --no-python-downloads --compile-bytecode

FROM api-base AS api-runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN rm -r /usr/local/lib/python3.14/ensurepip /usr/local/lib/python3.14/site-packages/pip /usr/local/lib/python3.14/site-packages/pip-*.dist-info \
    && rm /usr/local/bin/pip /usr/local/bin/pip3 /usr/local/bin/pip3.14 \
    && groupadd --system --gid 10001 devvisual && useradd --system --uid 10001 --gid 10001 --no-create-home devvisual
COPY --from=api-build /app/.venv ./.venv
ENV PATH="/app/.venv/bin:$PATH"
USER 10001:10001
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=2)"
# The access log would record share IDs. The application logs route templates instead.
CMD ["uvicorn", "--factory", "devvisual_api.main:run_app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log", "--proxy-headers"]
