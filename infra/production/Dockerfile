# syntax=docker/dockerfile:1
# One recipe, two images: `--target api` (also the worker and the migrations) and `--target web`.
FROM node:26-alpine AS base
WORKDIR /hestia
RUN npm install --global pnpm@12.29.0

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --frozen-lockfile --offline
ARG SITE_URL
ENV SITE_URL=$SITE_URL API_URL=http://api:4901 NEXT_TELEMETRY_DISABLED=1
RUN pnpm build
RUN pnpm --filter @hestia/api deploy --prod --legacy /out/api

FROM node:26-alpine AS api
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /out/api ./
USER node
CMD ["node", "dist/main.js"]

FROM node:26-alpine AS web
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=4900 API_URL=http://api:4901
COPY --from=build --chown=node:node /hestia/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /hestia/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /hestia/apps/web/public ./apps/web/public
USER node
CMD ["node", "apps/web/server.js"]
