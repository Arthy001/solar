FROM oven/bun:1-alpine

WORKDIR /app

# Copy workspace manifests
COPY package.json bun.lock ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY prisma ./prisma

# Install dependencies and generate Prisma Client
RUN bun install --frozen-lockfile
RUN bunx prisma generate --schema=prisma/schema.prisma

# Copy API source
COPY apps/api ./apps/api

ENV NODE_ENV=production
EXPOSE 3001

CMD ["bun", "run", "apps/api/src/index.ts"]
