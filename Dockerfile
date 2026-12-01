# HomeEase as one image: the Express API serves the built React app (see backend/server.js).

# Stage 1: build the React app. The output is plain files, so it is built once on the
# machine's own platform even when the final image is made for several platforms.
FROM --platform=$BUILDPLATFORM node:22-slim AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: the API with production dependencies only, plus the built app from stage 1.
FROM node:22-slim
ENV NODE_ENV=production PORT=5000
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=web /app/frontend/dist /app/frontend/dist
USER node
EXPOSE 5000
# seed.js is safe to repeat: it only adds the admin, services and demo professionals when missing.
CMD ["sh", "-c", "node seed.js && node server.js"]
