# --- Backend image -----------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /workspace
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY packages/backend/package.json packages/backend/
RUN npm ci --workspaces --include-workspace-root --omit=dev=false

FROM node:22-alpine AS build
WORKDIR /workspace
COPY --from=deps /workspace/node_modules ./node_modules
COPY --from=deps /workspace/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /workspace/packages/backend/node_modules ./packages/backend/node_modules
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared ./packages/shared
COPY packages/backend ./packages/backend
RUN npm -w @wordsmith/shared run build \
 && npm -w @wordsmith/backend run prisma:generate \
 && npm -w @wordsmith/backend run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl tini \
 && addgroup -S app && adduser -S app -G app \
 && mkdir -p /app/storage/portraits \
 && chown -R app:app /app
COPY --from=build --chown=app:app /workspace/node_modules ./node_modules
COPY --from=build --chown=app:app /workspace/packages ./packages
USER app
EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["sh", "-c", "npm -w @wordsmith/backend run prisma:deploy && node packages/backend/dist/server.js"]
