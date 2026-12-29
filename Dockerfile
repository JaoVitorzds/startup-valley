FROM node:26-bookworm-slim AS build
WORKDIR /game
COPY package*.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY apps apps
COPY packages packages
COPY assets assets
COPY tsconfig.json vite.config.ts index.html ./
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:26-bookworm-slim
WORKDIR /game
COPY --from=build /game/package*.json ./
COPY --from=build /game/node_modules node_modules
COPY --from=build /game/apps/server apps/server
COPY --from=build /game/packages packages
COPY --from=build /game/dist dist
ENV NODE_ENV=production HOST=0.0.0.0 PORT=2567
EXPOSE 2567
COPY scripts/docker.mjs scripts/docker.mjs
RUN mkdir /keys && chown node:node /keys
USER node
HEALTHCHECK --start-period=45s --timeout=5s --interval=30s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--import", "tsx", "apps/server/index.ts"]

