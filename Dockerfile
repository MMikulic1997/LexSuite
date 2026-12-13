# ── 1. Frontend build ─────────────────────────────────────────────────────────
FROM node:22-alpine AS web
WORKDIR /src
RUN npm i -g pnpm@9
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY shared ./shared
COPY frontend/package.json ./frontend/
RUN pnpm install --filter ./frontend... --frozen-lockfile
COPY frontend ./frontend
RUN pnpm --filter ./frontend build

# ── 2. Go backend build ───────────────────────────────────────────────────────
FROM golang:1.26-alpine AS api
WORKDIR /src
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend ./
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/server ./cmd/server \
 && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/sqlite2pg ./cmd/sqlite2pg

# ── 3. Runtime ────────────────────────────────────────────────────────────────
FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=api /out/ /app/
COPY --from=web /src/frontend/dist /app/public
ENV PORT=3001 \
    FRONTEND_BUILD=/app/public \
    UPLOADS_DIR=/app/data/uploads
EXPOSE 3001
CMD ["/app/server"]
