FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Адрес приёма заявок. Пустой — форма проверяет поля, но ничего не отправляет.
ARG NEXT_PUBLIC_LEAD_URL=
ENV NEXT_PUBLIC_LEAD_URL=$NEXT_PUBLIC_LEAD_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3100 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/scripts/seed.mjs ./scripts/seed.mjs
COPY --from=build --chown=node:node /app/lib ./lib
COPY --from=build --chown=node:node /app/data/products.json ./data/products.json
USER node
EXPOSE 3100
# каталог заливается в поиск при каждом старте, это доли секунды
CMD ["sh", "-c", "node scripts/seed.mjs && exec node server.js"]
