# syntax=docker/dockerfile:1

# ---- build: install all deps and build client + server ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- runtime: production deps + build output only ----
FROM node:24-alpine AS runtime
ENV NODE_ENV=production \
    API_PORT=3000 \
    STATIC_DIR=/app/dist/client \
    MIGRATIONS_DIR=/app/drizzle
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY drizzle ./drizzle
COPY scripts/docker-entrypoint.sh ./scripts/docker-entrypoint.sh
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
ENTRYPOINT ["sh", "scripts/docker-entrypoint.sh"]
