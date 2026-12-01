FROM node:22-slim

WORKDIR /app

COPY package.json bun.lock* ./
RUN npm install --omit=dev || npm install

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["npm", "start"]
