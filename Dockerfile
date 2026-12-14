FROM node:24-alpine AS frontend-development
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY index.html tsconfig.json vite.config.ts ./
COPY src ./src
COPY public ./public
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM frontend-development AS frontend-build
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_URL
RUN npm run build

FROM nginx:stable-alpine AS frontend
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /app/dist /usr/share/nginx/html

FROM rust:1.99-alpine AS backend-build
RUN apk add --no-cache musl-dev
WORKDIR /app
COPY backend/Cargo.toml backend/Cargo.lock ./
COPY backend/src ./src
RUN cargo build --release --locked

FROM alpine:3.23 AS backend
COPY --from=backend-build /app/target/release/alfrailexport-api /usr/local/bin/alfrailexport-api
ENV API_ADDR=0.0.0.0:3011
USER 65534:65534
EXPOSE 3011
ENTRYPOINT ["/usr/local/bin/alfrailexport-api"]
