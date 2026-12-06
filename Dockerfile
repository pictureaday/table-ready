# Table Ready — container image
# Version: 0.1.0 | Updated: 2026-12-05 18:50 EST

# ---- build stage ----
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx svelte-kit sync && npm run content:check && npm run build && npm prune --omit=dev

# ---- runtime stage ----
FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    PORT=3000 \
    CONTENT_DIR=/app/content \
    MIGRATIONS_DIR=/app/migrations
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
# Server modules are also used by the CLI scripts (admin, content check/review).
COPY --from=build /app/src/lib ./src/lib
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/migrations ./migrations
COPY --from=build /app/content ./content
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "build"]
