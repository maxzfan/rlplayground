FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DATA_DIR=/data SECURE_COOKIE=1 GOOGLE_REDIRECT_URI=https://rlplayground.com/api/google/callback
RUN mkdir /data && chown node:node /data
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json *.js serve.mjs ./
USER node
EXPOSE 3000
CMD ["node","serve.mjs"]
