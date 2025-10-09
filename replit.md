# Overview

This is a full-stack web application for a sewing factory (Amanda Brand) with a bilingual (Russian/English) public-facing website and an admin dashboard. The application allows visitors to browse collections, request catalogs, and contact the business. Administrators can manage collections, view requests, configure Telegram notifications, and edit site content dynamically including section backgrounds (colors/images with opacity and blur effects).

**Tech Stack:**
- Frontend: React with TypeScript, Vite, Wouter (routing), TanStack Query, shadcn/ui components, Tailwind CSS
- Backend: Express.js with TypeScript
- Database: PostgreSQL via Drizzle ORM with Neon serverless
- Authentication: Session-based with bcrypt password hashing
- External Integrations: Telegram Bot API for notifications

**Recent Updates (Oct 2025):**
- Fixed critical deployment bug: Removed `process.exit(0)` from init-admin.ts that was terminating the server process prematurely
- Fixed authentication in production: Changed cookie `secure` setting to `false` to allow cookies over HTTP (Replit/Vercel deployment compatibility)
- Added detailed logging for login and session management (`[LOGIN]` and `[AUTH/ME]` prefixes)
- Removed all health check endpoints (not needed for this project)
- Fixed server.listen configuration: removed `reusePort` option for better production compatibility
- Cleaned up duplicate process management code
- **Fixed Tailwind CSS configuration for production builds:**
  - Created `tailwind.config.ts` with proper content paths and theme configuration
  - Updated CSS variables format from `hsl(215, 25%, 15%)` to `215 25% 15%` for Tailwind v4 compatibility
  - Added font-family, colors, and border-radius to theme.extend
  - Production builds now work correctly on Vercel and other platforms
- **Fixed ES module imports for production (Vercel):**
  - Added `.js` extensions to all relative imports in api/ directory
  - Replaced all `@shared/*` aliases with relative paths `../shared/*` in server code
  - Fixed `ERR_MODULE_NOT_FOUND` error in production builds
  - All imports now follow ES module standards for Node.js without build-time aliases
- **Fixed Vite import issue for production (Vercel):**
  - Converted Vite imports to dynamic imports in `api/vite.ts`
  - Vite and `vite.config` now only load in development mode when actually needed
  - Prevents `ERR_MODULE_NOT_FOUND` errors for Vite-related files in production
  - Production server no longer attempts to load development-only dependencies
- **Fixed static files path resolution:**
  - Updated `serveStatic()` to check multiple possible paths for build directory
  - Now works correctly on Vercel (`dist/public`), Replit, and local environments
  - Prevents "Could not find the build directory" errors on different platforms
- Fixed critical bug: Section backgrounds (color/image) now properly apply from admin panel changes
- Implemented database initialization system that populates all sections with default content and style settings on server startup
- Added conditional CSS class application to prevent Tailwind classes from overriding custom background styles
- All sections (hero, collections, why_us, production) now support customizable backgrounds via admin panel
- Fixed Hero section: Default background image now conditionally renders only when no custom background is set, allowing admin panel changes to properly display

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Component Structure:**
- Uses React with functional components and hooks
- UI components from shadcn/ui (Radix UI primitives) located in `client/src/components/ui/`
- Custom components in `client/src/components/` for business logic (collection modal, admin forms, language provider)
- Page components in `client/src/pages/` (home, admin, login, not-found)

**State Management:**
- TanStack Query for server state management and caching
- React Context for language/i18n state (Russian/English toggle)
- React Hook Form with Zod validation for form handling

**Routing:**
- Wouter for client-side routing (lightweight alternative to React Router)
- Routes: `/` (home), `/login`, `/admin`, with 404 fallback

**Styling:**
- Tailwind CSS with custom design tokens for theming
- CSS variables for colors, fonts, and spacing
- Custom fonts: Inter (sans), Montserrat (heading), Playfair Display (serif)

## Backend Architecture

**API Structure:**
- RESTful API endpoints under `/api/*`
- Express middleware for JSON parsing, request logging, and session management
- Routes defined in `api/routes.ts` with type-safe handlers

**Authentication & Authorization:**
- Session-based authentication using express-session with PostgreSQL session store (connect-pg-simple)
- Password hashing with bcrypt (salt rounds: 10)
- Protected admin routes require authentication (no role-based checks, only session validation)
- **Automatic admin initialization:** Default admin user (username: `admin`, password: `admin2025`) is created automatically on server startup if no admin exists
- Admin credentials can be changed via Settings tab in admin panel (`/api/auth/change-password` endpoint)
- Sessions persist in PostgreSQL to maintain login state across server restarts

**Data Layer:**
- Storage abstraction in `api/storage.ts` implementing `IStorage` interface
- `DatabaseStorage` class handles all database operations
- Type-safe queries using Drizzle ORM
- **Database Initialization:** `initializeDefaultContent()` runs on server startup to populate default content for all sections (hero, collections, why_us, production) including text, fonts, colors, and background settings. Only creates missing entries, never overwrites existing data.

**Key Endpoints:**
- `/api/collections` - CRUD for product collections
- `/api/catalog-requests` - Submit and view catalog requests
- `/api/contact-requests` - Submit and view contact forms
- `/api/telegram-settings` - Configure Telegram bot notifications
- `/api/site-content` - Dynamic content management for i18n
- `/api/auth/*` - Login, logout, session management

## Database Schema

**Tables:**
- `collections` - Product collections with multilingual fields (name, description in RU/EN), images array, active status
- `catalog_requests` - Customer requests for catalogs, linked to collections, includes contact info
- `contact_requests` - General contact form submissions
- `site_content` - Dynamic CMS for translatable content (key-value pairs for RU/EN)
- `telegram_settings` - Bot token and chat ID configuration
- `users` - Admin user accounts with hashed passwords and roles

**Design Patterns:**
- UUID primary keys generated via PostgreSQL `gen_random_uuid()`
- Timestamps for audit trail (createdAt, updatedAt)
- Soft deletes via `isActive` flags on collections
- JSON fields for storing image arrays

## External Dependencies

**Database:**
- Neon Serverless PostgreSQL (via `@neondatabase/serverless`)
- Drizzle ORM for type-safe database access
- WebSocket support for serverless PostgreSQL connections

**Third-Party Services:**
- Telegram Bot API for sending notifications about new requests
- Sends formatted messages to configured chat when catalog/contact requests are submitted

**Development Tools:**
- Vite for fast development builds and HMR
- Replit-specific plugins for error overlay, cartographer, and dev banner
- esbuild for production server bundling

**UI Framework:**
- shadcn/ui component library built on Radix UI primitives
- Comprehensive set of accessible, customizable components
- Tailwind CSS for utility-first styling

**Form Handling:**
- React Hook Form for form state management
- Zod for schema validation (both client and server-side)
- `@hookform/resolvers` for Zod integration

**Session Management:**
- express-session for server-side sessions
- connect-pg-simple for PostgreSQL session storage
- Secure cookie-based session tokens