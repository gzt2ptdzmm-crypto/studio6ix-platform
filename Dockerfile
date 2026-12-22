# Portable container for a Studio 6IX-owned hosting account.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --include=dev
COPY . .
ARG NEXT_PUBLIC_STAGING=false
ARG NEXT_PUBLIC_NATIVE_BOOKINGS=false
ARG NEXT_PUBLIC_SITE_ORIGIN=
ARG NEXT_PUBLIC_INDEX_SITE=false
ENV NEXT_PUBLIC_STAGING=$NEXT_PUBLIC_STAGING
ENV NEXT_PUBLIC_NATIVE_BOOKINGS=$NEXT_PUBLIC_NATIVE_BOOKINGS
ENV NEXT_PUBLIC_SITE_ORIGIN=$NEXT_PUBLIC_SITE_ORIGIN
ENV NEXT_PUBLIC_INDEX_SITE=$NEXT_PUBLIC_INDEX_SITE
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/package*.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/scripts ./scripts
COPY --from=build --chown=node:node /app/next.config.mjs ./next.config.mjs
USER node
EXPOSE 3000
CMD ["sh", "-c", "npm run migrate && exec npm start"]
