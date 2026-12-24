# --- Backend image -----------------------------------------------------------
FROM node:26-alpine AS deps
WORKDIR /workspace
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY packages/backend/package.json packages/backend/
RUN npm ci --workspaces --include-workspace-root --omit=dev=false

FROM node:26-alpine AS build
WORKDIR /workspace
COPY --from=deps /workspace/node_modules ./node_modules
COPY package.json package-lock.json* ./
COPY tsconfig.base.json tsconfig.json ./
COPY packages/shared ./packages/shared
COPY packages/backend ./packages/backend
# prisma generate needs DATABASE_URL to be defined but never connects. Dummy value, this RUN only.
RUN export DATABASE_URL=postgresql://build:build@localhost:5432/build \
 && npm -w @wordsmith/shared run build \
 && npm -w @wordsmith/backend run prisma:generate \
 && npm -w @wordsmith/backend run build

FROM node:26-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache openssl tini \
 && addgroup -S app && adduser -S app -G app \
 && mkdir -p /app/storage/portraits \
 && chown -R app:app /app
COPY --from=build --chown=app:app /workspace/node_modules ./node_modules
COPY --from=build --chown=app:app /workspace/package.json /workspace/package-lock.json* ./
COPY --from=build --chown=app:app /workspace/packages ./packages
USER app
EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["sh", "-c", "npm -w @wordsmith/backend run prisma:deploy && node packages/backend/dist/server.js"]
