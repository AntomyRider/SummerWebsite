# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

# 1) Install dependencies from lockfile, plus explicit linux-x64-gnu optional
#    native binaries omitted by the Windows-generated package-lock.json
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund \
  && npm install --no-save --no-audit --no-fund \
    lightningcss-linux-x64-gnu@1.32.0 \
    @tailwindcss/oxide-linux-x64-gnu@4.3.3 \
    @next/swc-linux-x64-gnu@16.5.3 \
    @next/safe-image-optimization-linux-x64-gnu@0.0.5 \
    @unrs/resolver-binding-linux-x64-gnu@1.13.0

# 2) Build Prisma client & Next.js standalone bundle
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG NEXT_PUBLIC_SITE_URL=https://summerx.pro
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1
# Placeholder DATABASE_URL used solely so Prisma 7 config loads during generate/build
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"

RUN npx prisma generate --schema prisma/schema.prisma
RUN npm run build

# 3) One-shot migration/db-push runner (invoked explicitly via compose profile)
FROM base AS migrator
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json prisma.config.ts ./
COPY prisma ./prisma
CMD ["npx", "prisma", "db", "push", "--schema", "prisma/schema.prisma"]

# 4) Minimal production runtime (non-root)
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/v1/public/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
