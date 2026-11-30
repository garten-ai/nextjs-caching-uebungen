FROM oven/bun:1.4.5
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 BUN_INSTALL_CACHE_DIR=/tmp/bun-cache
COPY package.json tsconfig.json ./
COPY src ./src
EXPOSE 4000
CMD ["bun", "src/index.ts"]
