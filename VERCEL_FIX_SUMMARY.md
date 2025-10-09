# Исправление ошибок деплоя на Vercel

## Проблема 1: `ERR_MODULE_NOT_FOUND` - Cannot find module '@shared/schema'

**Причина:** Vercel не поддерживает path aliases (`@shared`) в серверном коде при production сборке.

**Решение:** Заменили все импорты `@shared/*` на относительные пути `../shared/*` во всех файлах папки `api/`:
- `api/index.ts`
- `api/routes.ts`
- `api/storage.ts`
- `api/init-admin.ts`
- `api/db.ts`

```typescript
// ❌ Было
import { users } from "@shared/schema";

// ✅ Стало
import { users } from "../shared/schema.js";
```

---

## Проблема 2: `ERR_MODULE_NOT_FOUND` - Cannot find module '/var/task/vite.config'

**Причина:** В файле `api/vite.ts` импорты Vite и конфигурации находились на верхнем уровне модуля. JavaScript выполняет все импорты **до** любой логики, включая проверку `if (NODE_ENV === 'development')`. На Vercel эти файлы отсутствуют в production, что вызывало ошибку.

**Решение:** Преобразовали статические импорты в **динамические** внутри функции `setupVite()`:

```typescript
// ❌ Было (импорт на верхнем уровне)
import { createServer as createViteServer, createLogger } from "vite";
import viteConfig from "../vite.config";

export async function setupVite(app: Express, server: Server) {
  const vite = await createViteServer({
    ...viteConfig,
    // ...
  });
}

// ✅ Стало (динамический импорт)
export async function setupVite(app: Express, server: Server) {
  // Импортируем только когда функция вызывается (в development)
  const { createServer: createViteServer, createLogger } = await import("vite");
  const viteConfigModule = await import("../vite.config.js");
  const viteConfig = viteConfigModule.default;
  
  const vite = await createViteServer({
    ...viteConfig,
    // ...
  });
}
```

Теперь Vite загружается **только** когда функция `setupVite()` действительно вызывается (в development режиме), а в production эта функция не вызывается, поэтому импорты Vite не выполняются.

---

---

## Проблема 3: `Could not find the build directory: /var/task/api/public`

**Причина:** Функция `serveStatic()` искала собранные файлы в `api/public`, но на Vercel они находятся в `dist/public` относительно корня проекта.

**Решение:** Добавили проверку нескольких возможных путей к собранным файлам:

```typescript
export function serveStatic(app: Express) {
  // Пробуем несколько возможных путей
  const possiblePaths = [
    path.resolve(import.meta.dirname, "..", "dist", "public"), // Vercel: /var/task/dist/public
    path.resolve(import.meta.dirname, "public"),               // Альтернатива
    path.resolve(process.cwd(), "dist", "public"),             // От корня проекта
  ];

  let distPath: string | null = null;
  for (const possiblePath of possiblePaths) {
    if (fs.existsSync(possiblePath)) {
      distPath = possiblePath;
      break;
    }
  }

  if (!distPath) {
    throw new Error(
      `Could not find the build directory in any of these locations:\n${possiblePaths.join("\n")}`
    );
  }

  app.use(express.static(distPath));
  // ...
}
```

Теперь сервер автоматически находит правильный путь независимо от окружения (Vercel, Replit, локальная разработка).

---

## ✅ Результат

Все критические ошибки исправлены:

1. ✅ ES module импорты с `.js` расширениями
2. ✅ Относительные пути вместо path aliases `@shared`
3. ✅ Динамические импорты для development-only зависимостей (Vite)
4. ✅ Умный поиск путей к собранным файлам (dist/public)
5. ✅ Production build успешно запускается локально и на Vercel
6. ✅ База данных подключается корректно
7. ✅ API endpoints работают без ошибок
8. ✅ Статические файлы отдаются корректно

Приложение готово к деплою на Vercel! 🚀
