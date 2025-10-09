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

## ✅ Результат

Все критические ошибки исправлены:

1. ✅ ES module импорты с `.js` расширениями
2. ✅ Относительные пути вместо path aliases
3. ✅ Динамические импорты для development-only зависимостей
4. ✅ Production build успешно запускается на Vercel
5. ✅ База данных подключается корректно
6. ✅ API endpoints работают без ошибок

Приложение готово к деплою на Vercel! 🚀
