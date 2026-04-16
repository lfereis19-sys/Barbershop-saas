FROM node:20-alpine AS builder

WORKDIR /app

# Copia package.json da raiz E do backend
COPY package*.json ./
COPY backend/package*.json ./backend/

# Instala deps do workspace backend
RUN npm install --workspace=backend

# Copia o código do backend
COPY backend/ ./backend/

FROM node:20-alpine

RUN apk add --no-cache wget

WORKDIR /app/backend

COPY --from=builder /app/backend ./
COPY --from=builder /app/node_modules ../node_modules

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001 -G nodejs && \
    mkdir -p uploads logs && \
    chown -R nodeuser:nodejs /app/backend

USER nodeuser

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:4000/health || exit 1

CMD ["node", "src/server.js"]