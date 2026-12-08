# HotspotCloud — Setup Guide

## Prerequisites

- Node.js >= 20
- npm >= 10
- Docker Desktop (for local PostgreSQL and Redis)
- Supabase CLI (optional, for local Supabase)

## 1. Clone and Install

```bash
git clone https://github.com/Munyah17/WiFi-Hotspot-Systemv2.1.git
cd WiFi-Hotspot-Systemv2.1
npm install
```

## 2. Database Setup

### Option A: Local PostgreSQL (Docker)

```bash
# Start PostgreSQL and Redis
docker-compose -f infra/docker-compose.yml up -d postgres redis

# Run migrations
psql postgresql://postgres:postgres@localhost:5432/hotspotcloud -f infra/supabase/migrations/001_initial_schema.sql
```

### Option B: Supabase (Recommended)

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run `infra/supabase/migrations/001_initial_schema.sql`
3. Copy your project URL and anon key to `.env` files

## 3. Environment Variables

### API (`apps/api/.env`)

```env
NODE_ENV=development
PORT=3001
CORS_ORIGIN=http://localhost:3000
DATABASE_URL=postgresql://...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret
JWT_REFRESH_SECRET=your-refresh-secret
ENCRYPTION_KEY=your-32-byte-key
```

### Web (`apps/web/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## 4. Run Development Servers

```bash
# Start API
npm run start:dev --workspace=apps/api

# Start Web (in another terminal)
npm run dev --workspace=apps/web
```

Or run both:

```bash
npm run dev
```

## 5. Access the Application

- **Web Dashboard:** http://localhost:3000
- **API:** http://localhost:3001
- **API Health:** http://localhost:3001/health

## 6. Next Steps

- Implement Supabase authentication
- Connect device adapters to real vendor APIs
- Integrate payment providers (EcoCash, OneMoney)
- Set up WebSocket for real-time updates
- Deploy to Vercel (frontend) and your preferred backend host
