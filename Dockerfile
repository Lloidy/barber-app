# ========== Этап 1: Сборка фронтенда ==========
FROM node:20-slim AS frontend-builder

WORKDIR /app/frontend

# Копируем ТОЛЬКО package файлы (не node_modules благодаря .dockerignore)
COPY frontend/package*.json ./

# Устанавливаем зависимости ВНУТРИ контейнера
RUN npm ci

# Копируем исходники
COPY frontend/ ./

# Собираем
RUN npm run build

# ========== Этап 2: Финальный образ с бэкендом ==========
FROM node:20-slim

WORKDIR /app

# Устанавливаем зависимости для компиляции sqlite3
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    wget \
    && rm -rf /var/lib/apt/lists/*

# Копируем ТОЛЬКО package файлы бэкенда
COPY server/package*.json ./server/

# Переходим в папку сервера
WORKDIR /app/server

# Устанавливаем зависимости ВНУТРИ контейнера (компиляция sqlite3 для Linux)
RUN npm ci

# Копируем исходники бэкенда (не включая node_modules)
COPY server/ ./

# Копируем собранный фронтенд
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

# Создаем директории для данных
RUN mkdir -p /app/server/database /app/server/uploads/appointments

# Рабочая директория
WORKDIR /app/server

# Порт
EXPOSE 3000

# Переменные окружения
ENV NODE_ENV=production
ENV PORT=3000

# Запуск
CMD ["node", "app.js"]