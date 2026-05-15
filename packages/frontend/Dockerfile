# syntax=docker/dockerfile:1
# Build context for this image is the monorepo root.

# ── Stage 1: Install dependencies ──────────────────────────────
FROM node:22-alpine AS deps
WORKDIR /workspace
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY packages/frontend/package.json packages/frontend/
COPY packages/backend/package.json packages/backend/
RUN npm ci --workspaces --include-workspace-root

# ── Stage 2: Build ─────────────────────────────────────────────
FROM node:22-alpine AS build
WORKDIR /workspace
COPY --from=deps /workspace/node_modules ./node_modules
COPY package.json package-lock.json* ./
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared ./packages/shared
COPY packages/frontend ./packages/frontend
RUN npm -w @wordsmith/shared run build

# Vite reads .secrets at build time and bakes VITE_* vars into the bundle.
RUN --mount=type=secret,id=app_secrets,target=/workspace/packages/frontend/.secrets \
    npm -w @wordsmith/frontend run build

# ── Stage 3: Serve ─────────────────────────────────────────────
FROM nginx:stable-alpine AS serve
RUN rm /etc/nginx/conf.d/default.conf
COPY packages/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/packages/frontend/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
