# syntax=docker/dockerfile:1

FROM node:24-slim AS build

WORKDIR /app

RUN npm install --global pnpm@12.4.1

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build


FROM nginx:stable-alpine AS runtime

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
# Prefer Coolify/nginx HTTP 301s from the redirects.ts inventory.
COPY --from=build /app/dist/nginx-redirects.conf /etc/nginx/redirects.d/redirects.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
