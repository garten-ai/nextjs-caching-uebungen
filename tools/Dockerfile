FROM node:22-bookworm-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends bash curl jq \
 && rm -rf /var/lib/apt/lists/*
RUN npm install -g autocannon@9.0.0 && npm cache clean --force
ENV NEXT_TELEMETRY_DISABLED=1
# Root as working directory so that the documented relative paths resolve.
WORKDIR /
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
