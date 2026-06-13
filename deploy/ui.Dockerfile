# Multi-stage: Node build -> nginx static server.
# VITE_ENGINE_BASE_URL="" makes all API calls relative (/v1/...) so nginx
# can proxy them to the engine container — no CORS needed, engine stays internal.

FROM node:20-alpine AS build
WORKDIR /app

COPY ui/package.json ui/package-lock.json ./
RUN npm ci

COPY ui/ ./
ARG VITE_ENGINE_BASE_URL=""
RUN npm run build

FROM nginx:1.27-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY deploy/nginx.default.conf.template /etc/nginx/templates/default.conf.template

ENV ENGINE_HOST=engine
ENV ENGINE_PORT=5217

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/ || exit 1
