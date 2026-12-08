# HotspotCloud — Technical Architecture

## 1. System Overview

HotspotCloud is a multi-tenant SaaS platform that provides cloud-based management for Wi-Fi hotspot businesses. It abstracts vendor-specific network devices behind a unified internal interface, enabling operators to manage heterogeneous hardware from a single dashboard.

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENTS                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Operator Web │  │ Customer Web │  │   Mobile App (Flutter)│  │
│  │   (Next.js)  │  │  (Next.js)   │  │                      │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
└─────────┼──────────────────┼─────────────────────┼──────────────┘
          │                  │                     │
          └──────────────────┴─────────────────────┘
                             │
                    ┌────────▼────────┐
                    │   API Gateway   │
                    │   (NestJS /     │
                    │    Fastify)     │
                    └────────┬────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
   ┌──────▼──────┐   ┌───────▼───────┐  ┌───────▼───────┐
   │  Auth &     │   │  Business     │   │  Device       │
   │  Tenancy    │   │  Logic        │   │  Gateway      │
   │  Service    │   │  Services     │   │  Service      │
   └──────┬──────┘   └───────┬───────┘  └───────┬───────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
                    ┌────────▼────────┐
                    │   PostgreSQL    │
                    │   (Supabase)    │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │     Redis       │
                    │  (Cache/Queue)  │
                    └─────────────────┘
```

### Device Communication Architecture

```
                    CLOUD PLATFORM
                           │
              ┌────────────▼────────────┐
              │   Device Gateway Service │
              │   (WebSocket / MQTT)     │
              └────────────┬────────────┘
                           │
              ┌────────────▼────────────┐
              │    Message Broker        │
              │    (Redis Pub/Sub / NATS)│
              └────────────┬────────────┘
                           │
              ┌────────────▼────────────┐
              │   Site Agent / Bridge    │
              │   (Go, outbound-only)    │
              └────────────┬────────────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
   ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐
   │  MikroTik   │  │   Ruijie    │  │  TP-Link    │
   │  RouterOS   │  │   RG-SMP+   │  │   Omada     │
   │  REST API   │  │   REST API  │  │  Controller │
   └─────────────┘  └─────────────┘  └─────────────┘
```

## 2. Core Components

### 2.1 Frontend Applications

| App | Technology | Purpose |
|---|---|---|
| Operator Dashboard | Next.js + React + Tailwind | Multi-site management, vouchers, users, reports |
| Customer Portal | Next.js + React | Package purchase, voucher activation, account self-service |
| Mobile App | Flutter | Operator and customer mobile access |

### 2.2 Backend Services

| Service | Technology | Responsibility |
|---|---|---|
| API Gateway | NestJS / Fastify | REST/GraphQL API, auth, rate limiting |
| Auth Service | NestJS + JWT | Authentication, RBAC, tenant isolation |
| Business Logic | NestJS | Vouchers, packages, customers, agents, payments |
| Device Gateway | NestJS + WebSocket | Secure device communication, command routing |
| Vendor Adapters | TypeScript | MikroTik, Ruijie, TP-Link, Wavlink integrations |
| Payment Service | NestJS | EcoCash, OneMoney, ZIPIT, card payments |
| Reporting Service | NestJS + BullMQ | Report generation, exports, scheduling |
| Notification Service | NestJS + WebSocket | Real-time alerts, SMS/email notifications |

### 2.3 Data Layer

| Component | Technology | Purpose |
|---|---|---|
| Primary Database | PostgreSQL (Supabase) | Multi-tenant relational data |
| Cache | Redis | Sessions, rate limiting, hot data |
| Message Queue | BullMQ (Redis) | Background jobs, report generation |
| Real-time | WebSocket / Socket.io | Live device status, customer notifications |
| File Storage | Supabase Storage / S3 | Voucher PDFs, configuration backups, exports |

### 2.4 Device Agent

| Component | Technology | Purpose |
|---|---|---|
| Site Agent | Go | Outbound-only connection to cloud, local device management |
| Agent Protocol | MQTT or WebSocket | Secure, bidirectional command channel |
| Local Cache | SQLite / BoltDB | Offline tolerance, config caching |

## 3. Multi-Tenancy

### Tenant Isolation Strategy

- **Row-Level Security (RLS):** PostgreSQL RLS policies enforce tenant isolation at the database level.
- **JWT Claims:** Each JWT contains `tenant_id` and `user_id`.
- **API Middleware:** All queries are automatically scoped to the authenticated tenant.
- **Device Scoping:** Devices are linked to tenants; cross-tenant access is impossible.

### Tenant Hierarchy

```
Platform
└── Tenant (Hotspot Operator)
    ├── Organization
    ├── Users (Admins, Managers, Agents)
    ├── Sites (Physical Locations)
    │   ├── Devices (Routers, APs)
    │   └── Customers
    ├── Packages
    ├── Vouchers
    └── Payments
```

## 4. Vendor Adapter Pattern

### Internal Device Interface

All vendor adapters implement a common interface:

```typescript
interface DeviceAdapter {
  // Connection
  connect(credentials: DeviceCredentials): Promise<void>;
  disconnect(): Promise<void>;
  
  // Monitoring
  getStatus(): Promise<DeviceStatus>;
  getMetrics(): Promise<DeviceMetrics>;
  getClients(): Promise<Client[]>;
  
  // User Management
  createUser(user: HotspotUser): Promise<string>;
  updateUser(id: string, user: Partial<HotspotUser>): Promise<void>;
  deleteUser(id: string): Promise<void>;
  getUsers(): Promise<HotspotUser[]>;
  
  // Voucher Management
  createVoucher(voucher: Voucher): Promise<string>;
  activateVoucher(code: string): Promise<void>;
  revokeVoucher(code: string): Promise<void>;
  
  // Network Management
  getInterfaces(): Promise<NetworkInterface[]>;
  reboot(): Promise<void>;
  backupConfig(): Promise<string>;
  restoreConfig(config: string): Promise<void>;
  
  // Diagnostics
  ping(target: string): Promise<PingResult>;
  traceroute(target: string): Promise<TracerouteResult>;
  getLogs(): Promise<LogEntry[]>;
}
```

### Vendor-Specific Implementations

| Vendor | Adapter | Protocol | Capabilities |
|---|---|---|---|
| MikroTik | `MikroTikAdapter` | RouterOS REST API | Full device management, hotspot, firewall, monitoring |
| Ruijie | `RuijieAdapter` | RG-SMP+ REST API | User management, access control, logs, MAB |
| TP-Link | `TpLinkAdapter` | Omada Controller Open API | AP management, client monitoring, network config |
| Wavlink | `WavlinkAdapter` | Model-specific | Limited, depends on model |
| OpenWrt | `OpenWrtAdapter` | Local agent / SSH | Full device management via agent |

## 5. Security Architecture

### Authentication & Authorization

- **JWT + Refresh Tokens** for user sessions
- **Multi-Factor Authentication (MFA)** for admin accounts
- **Role-Based Access Control (RBAC)** with granular permissions
- **API Key Authentication** for device agents and integrations

### Data Protection

- **Encryption at Rest:** PostgreSQL TDE, encrypted backups
- **Encryption in Transit:** TLS 1.3 for all API communications
- **Credential Encryption:** Device credentials encrypted with AES-256-GCM
- **Secret Management:** HashiCorp Vault or AWS Secrets Manager

### Device Security

- **Outbound-Only Connections:** Devices connect to cloud, never expose management interfaces
- **Mutual TLS (mTLS):** Device agents authenticate with client certificates
- **Least-Privilege Accounts:** Dedicated restricted accounts on routers
- **Command Validation:** All device commands validated and sanitized
- **Rate Limiting:** Prevent abuse and brute-force attacks

### Audit & Compliance

- **Audit Logs:** Every configuration change, login, and sensitive operation logged
- **Immutable Logs:** Append-only audit trail
- **Data Retention:** Configurable retention policies
- **Compliance:** GDPR-ready data handling

## 6. Real-Time Architecture

### WebSocket Events

| Event | Direction | Payload |
|---|---|---|
| `device.status.changed` | Server → Client | Device ID, online/offline, metrics |
| `device.metrics.updated` | Server → Client | CPU, memory, bandwidth, clients |
| `voucher.activated` | Server → Client | Voucher code, customer, package |
| `payment.completed` | Server → Client | Transaction ID, amount, method |
| `alert.triggered` | Server → Client | Alert type, severity, device/site |
| `command.result` | Server → Client | Command ID, status, output |

### Message Queue

- **BullMQ** for background jobs:
  - Report generation
  - Voucher batch printing
  - Payment reconciliation
  - Device health checks
  - Data aggregation

## 7. Offline Tolerance

### Site Agent Resilience

The site agent is designed to continue operating when the cloud connection is lost:

1. **Local Enforcement:** Existing hotspot sessions and access policies continue to work.
2. **Command Queue:** Commands are queued locally and synced when connection is restored.
3. **Config Cache:** Critical configurations cached locally for offline reference.
4. **Heartbeat:** Agent sends periodic heartbeats; cloud detects offline devices.
5. **Graceful Degradation:** Non-critical features disabled, core hotspot functions preserved.

## 8. Deployment Architecture

### Cloud Infrastructure

| Component | Provider | Purpose |
|---|---|---|
| Compute | AWS ECS / Hetzner | Containerized services |
| Database | Supabase / AWS RDS | Managed PostgreSQL |
| Cache | Redis (Upstash / AWS ElastiCache) | Sessions, queues |
| Storage | Supabase Storage / AWS S3 | Files, backups |
| CDN | Cloudflare / Vercel | Frontend delivery |
| DNS | Cloudflare | Domain management |
| Monitoring | Datadog / Grafana | APM, logging, alerts |

### Deployment Model

- **Frontend:** Vercel (Next.js)
- **Backend:** Docker containers on ECS/Hetzner
- **Database:** Supabase (managed PostgreSQL)
- **Cache/Queue:** Redis
- **CI/CD:** GitHub Actions

## 9. Integration Points

### Payment Providers

| Provider | Integration | Market |
|---|---|---|
| EcoCash | Direct API / aggregator | Zimbabwe |
| OneMoney | Direct API / aggregator | Zimbabwe |
| InnBucks | Via payment gateway | Zimbabwe |
| ZIPIT | Via payment gateway | Zimbabwe |
| Visa/Mastercard | Stripe / PayStack | Global |

### Vendor APIs

| Vendor | API Type | Documentation |
|---|---|---|
| MikroTik | REST API | `docs/api/mikrotik-rest-api.md` |
| Ruijie | REST API | `docs/api/ruijie-rg-smp-api.md` |
| TP-Link | Omada Open API | https://www.tp-link.com/us/business-networking/omada-sdn/ |
| Wavlink | Model-specific | TBD |

## 10. Scalability Considerations

- **Horizontal Scaling:** Stateless API services, shared Redis cache
- **Database Sharding:** Tenant-based sharding for large deployments
- **CDN:** Static assets and cached API responses
- **Connection Pooling:** PgBouncer for database connections
- **Read Replicas:** Read-heavy reporting queries offloaded to replicas
- **Microservices:** Modular services allow independent scaling

## 11. Technology Stack Summary

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | NestJS, TypeScript, Fastify |
| Database | PostgreSQL (Supabase) |
| Cache | Redis |
| Queue | BullMQ |
| Real-time | Socket.io / WebSocket |
| Auth | JWT, Passport.js, MFA |
| Payments | Stripe, PayStack, custom EcoCash/OneMoney adapters |
| Device Agent | Go, MQTT/WebSocket |
| Mobile | Flutter |
| Infrastructure | Docker, Kubernetes/ECS, Terraform |
| Monitoring | Datadog, Grafana, Sentry |
