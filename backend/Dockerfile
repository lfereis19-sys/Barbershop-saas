FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

FROM node:20-alpine

RUN apk add --no-cache wget

WORKDIR /app

COPY --from=builder /app ./

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodeuser -u 1001 -G nodejs && \
    mkdir -p uploads logs && \
    chown -R nodeuser:nodejs /app

USER nodeuser

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:4000/health || exit 1

# ✅ Apenas o server — migration fica no docker-compose command
CMD ["node", "src/server.js"]