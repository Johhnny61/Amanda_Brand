# Инструкция по деплою на Vercel

## ✅ Что уже сделано

Приложение готово к деплою на Vercel. Все критические проблемы исправлены:

1. ✅ **Tailwind CSS конфигурация** - создан `tailwind.config.ts` с правильными настройками
2. ✅ **CSS переменные** - обновлены в формат, совместимый с Tailwind v4
3. ✅ **ES module импорты** - добавлены `.js` расширения и убраны псевдонимы `@shared` из серверного кода
4. ✅ **Vite dynamic imports** - Vite загружается только в development режиме через динамические импорты
5. ✅ **Static files path resolution** - умный поиск путей к собранным файлам для разных платформ
6. ✅ **Production build** - успешно тестирован локально с полным подключением к БД
7. ✅ **Аутентификация** - настроена для работы через HTTP (`secure: false`)
8. ✅ **Автоинициализация** - админ пользователь создается автоматически при старте

## 🚀 Шаги для деплоя

### 1. Подготовка базы данных

Вам нужна PostgreSQL база данных. Рекомендуемые варианты:
- **Neon** (бесплатный тир) - https://neon.tech
- **Supabase** (бесплатный тир) - https://supabase.com
- **Vercel Postgres** - https://vercel.com/storage/postgres

После создания БД скопируйте строку подключения (DATABASE_URL).

### 2. Настройка переменных окружения в Vercel

В настройках проекта на Vercel добавьте:

```
DATABASE_URL=postgresql://user:password@host/database?sslmode=require
NODE_ENV=production
SESSION_SECRET=your-random-secret-here
```

**Важно:** `SESSION_SECRET` должен быть случайной строкой (минимум 32 символа). Можно сгенерировать так:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Deploy на Vercel

#### Через GitHub:
1. Пушите код в GitHub репозиторий
2. Импортируйте проект в Vercel
3. Vercel автоматически обнаружит настройки и выполнит деплой

#### Через Vercel CLI:
```bash
npm i -g vercel
vercel
```

### 4. После деплоя

1. **Проверьте логи**: В Vercel Dashboard → Functions → Logs
2. **Войдите в админку**: 
   - URL: `https://ваш-домен.vercel.app/login`
   - Логин: `admin`
   - Пароль: `admin2025`
3. **Сразу смените пароль** в настройках админки!

## 🔧 Настройка Telegram уведомлений (опционально)

1. Создайте бота через @BotFather в Telegram
2. Получите Bot Token
3. Узнайте свой Chat ID (через @userinfobot)
4. Добавьте в админке: Settings → Telegram Settings

## ⚠️ Известные особенности

- **Cookie настройки**: `secure: false` позволяет работу через HTTP. Для HTTPS можно изменить на `true` в `api/index.ts`
- **Первый запуск**: Админ создается автоматически при старте сервера
- **База данных**: Схема применяется автоматически через Drizzle (migration-free setup)

## 🐛 Отладка проблем

### Если сборка не проходит:
```bash
npm run build
# Проверьте вывод на ошибки
```

### Если authentication не работает:
1. Проверьте наличие DATABASE_URL
2. Проверьте наличие SESSION_SECRET
3. Проверьте логи в Vercel Dashboard

### Если стили не применяются:
- Убедитесь, что `tailwind.config.ts` присутствует в репозитории
- Проверьте, что build прошел успешно

## 📝 Технические детали

**Build команда:** `npm run build`
- Собирает frontend (Vite)
- Собирает backend (esbuild)
- Выход: `dist/public` (frontend) + `dist/index.js` (backend)

**Start команда:** `node dist/index.js`
- Запускает Express сервер
- Сервер раздает статику из `dist/public`
- API доступно на `/api/*`

## ✅ Checklist перед деплоем

- [ ] База данных создана и DATABASE_URL получен
- [ ] SESSION_SECRET сгенерирован
- [ ] Переменные окружения добавлены в Vercel
- [ ] `npm run build` выполняется без ошибок локально
- [ ] Код запушен в GitHub
- [ ] Проект импортирован в Vercel

После успешного деплоя ваш сайт будет доступен на `*.vercel.app`! 🎉
