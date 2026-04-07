# Rolodex — Personal Networking CRM

## Overview

A personal relationship manager for capturing notes, meeting history, flexible labels, and context about people you meet professionally and personally. Designed for quick note capture after meetings, conferences, networking events, classes, and travel.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui + wouter routing

## Architecture

### Frontend (`artifacts/crm/`)
- React + Vite app at `/`
- Pages: Dashboard, Contacts, Contact Detail, Interactions, Reminders, Labels
- Warm terracotta + sand color scheme with Lora serif headings
- All API calls via generated React Query hooks from `@workspace/api-client-react`

### Backend (`artifacts/api-server/`)
- Express 5 API server at `/api`
- Routes: contacts, interactions, labels, reminders, dashboard
- Full CRUD for all entities

### Database (`lib/db/`)
- Tables: contacts, labels, contact_labels (join), interactions, reminders
- Contacts support flexible labels via many-to-many join table

### API Spec (`lib/api-spec/openapi.yaml`)
- OpenAPI 3.1 spec — source of truth for all API contracts
- Includes CRUD endpoints + dashboard summary/activity/category-breakdown

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Future Integrations (Planned)

The data model and architecture are structured for clean addition of:
- Apple Calendar integration (interactions and reminders map naturally to calendar events)
- Apple Reminders integration (reminders table maps 1:1 to Reminders items)
- Multi-user support (add userId column to all tables)
