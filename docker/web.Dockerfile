FROM node:22-alpine AS build
WORKDIR /site
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
# An empty base URL means the same origin: nginx forwards /api to the server.
RUN VITE_API_MODE=live VITE_API_BASE_URL= npm run build

FROM nginx:1.28-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /site/dist /usr/share/nginx/html
