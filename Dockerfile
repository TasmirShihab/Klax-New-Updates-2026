# Blocks Release builds this image and serves it on port 8080.
# Adapted from the `blocks new web` template: Klax has no Blocks login yet,
# so none of the VITE_BLOCKS_* build args are needed.

FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./

RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .

# Blocks Release passes the environment name (dev, stg, …) as ci_build.
ARG ci_build=dev

RUN NODE_OPTIONS="--max-old-space-size=4096" npm run build -- --mode "${ci_build}"

FROM nginxinc/nginx-unprivileged:1.29-alpine

COPY --from=builder /app/dist /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

# HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
#   CMD wget -qO- http://localhost:8080/ || exit 1
