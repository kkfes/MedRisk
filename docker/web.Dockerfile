FROM node:22-alpine AS build
WORKDIR /site
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
# An empty base URL means the same origin: nginx forwards /api to the server.
RUN VITE_API_MODE=live VITE_API_BASE_URL= npm run build

# The test laboratory, a site of its own.
FROM nginx:1.28-alpine AS lab
# Only this name is filled in, so the variables of nginx stay as they are.
ENV NGINX_ENVSUBST_FILTER=^LAB_API_KEY$
COPY docker/lab.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /site/dist-lab /usr/share/nginx/html

FROM nginx:1.28-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /site/dist /usr/share/nginx/html
