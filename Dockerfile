FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY main.js data.json ./
COPY public/ ./public/

USER node
EXPOSE 3000
CMD ["node", "main.js"]
