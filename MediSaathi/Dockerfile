# API image (Render / Cloud Run). Build context: MediSaathi/
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
RUN npm ci --omit=dev -w server -w shared --include-workspace-root=false && npm cache clean --force
COPY shared shared
COPY server/src server/src
COPY server/data server/data
USER node
EXPOSE 8080
CMD ["node", "server/src/index.js"]
