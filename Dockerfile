FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY hosted.cjs cost.js app.js index.html ./
USER node
CMD ["node", "hosted.cjs"]
