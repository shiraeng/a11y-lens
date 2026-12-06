# ---- build ----
FROM mcr.microsoft.com/playwright:v1.63.0-noble AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci
COPY . .
ARG VITE_REPO_URL
RUN npm run build && npm prune --omit=dev

# ---- run ----
# The official Playwright image already contains Chromium and its system libraries.
FROM mcr.microsoft.com/playwright:v1.63.0-noble
ENV NODE_ENV=production PORT=4000 DATA_DIR=/data
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server/package.json ./server/
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/server/demo ./server/demo
COPY --from=build /app/web/dist ./web/dist
RUN mkdir -p /data && chown pwuser:pwuser /data
VOLUME /data
EXPOSE 4000
USER pwuser
CMD ["node", "server/dist/index.js"]
