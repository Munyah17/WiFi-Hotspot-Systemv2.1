# HotspotCloud

Multi-tenant cloud platform for Wi-Fi hotspot management.

## Documentation

- [Product Requirements Document](docs/PRD.md)
- [Technical Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [MikroTik REST API](docs/api/mikrotik-rest-api.md)
- [Ruijie RG-SMP+ API](docs/api/ruijie-rg-smp-api.md)

## Project Structure

```
hotspotcloud/
├── apps/
│   ├── web/          # Next.js frontend (operator dashboard + customer portal)
│   └── api/          # NestJS backend API
├── packages/
│   └── shared/       # Shared TypeScript types and utilities
├── docs/             # Product and technical documentation
├── infra/            # Infrastructure and deployment configs
└── package.json      # Monorepo root
```

## Getting Started

### Prerequisites

- Node.js >= 20
- npm >= 10
- Docker (optional, for local database)

### Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development servers
npm run dev
```

### Running with Docker

```bash
# Start all services
docker-compose -f infra/docker-compose.yml up -d

# View logs
docker-compose -f infra/docker-compose.yml logs -f
```

## Tech Stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS
- **Backend:** NestJS, TypeScript, Fastify
- **Database:** PostgreSQL (Supabase)
- **Cache/Queue:** Redis, BullMQ
- **Real-time:** WebSocket / Socket.io
- **Auth:** JWT, Passport.js, MFA
- **Payments:** EcoCash, OneMoney, ZIPIT, Stripe

## License

Private - All rights reserved.
