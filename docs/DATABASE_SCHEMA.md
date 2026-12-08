# HotspotCloud — Database Schema

## 1. Overview

The database uses PostgreSQL with Row-Level Security (RLS) for multi-tenant isolation. All tables include `tenant_id` to enforce data separation between operators.

## 2. Core Tables

### 2.1 Tenancy & Users

#### `tenants`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR(255) | Business name |
| slug | VARCHAR(255) | URL-friendly identifier |
| email | VARCHAR(255) | Contact email |
| phone | VARCHAR(50) | Contact phone |
| country | VARCHAR(2) | ISO country code |
| currency | VARCHAR(3) | Default currency (USD, ZWL, etc.) |
| subscription_plan | VARCHAR(50) | Current plan |
| subscription_status | VARCHAR(20) | active, trial, past_due, canceled |
| trial_ends_at | TIMESTAMP | Trial expiration |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `users`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| email | VARCHAR(255) | Login email |
| password_hash | VARCHAR(255) | Hashed password |
| first_name | VARCHAR(100) | First name |
| last_name | VARCHAR(100) | Last name |
| role | VARCHAR(50) | admin, manager, agent, customer |
| phone | VARCHAR(50) | Phone number |
| avatar_url | TEXT | Profile picture |
| mfa_enabled | BOOLEAN | MFA status |
| mfa_secret | VARCHAR(255) | MFA secret (encrypted) |
| status | VARCHAR(20) | active, suspended, pending |
| last_login_at | TIMESTAMP | Last login |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `roles`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR(100) | Role name |
| description | TEXT | Role description |
| permissions | JSONB | Permission matrix |
| created_at | TIMESTAMP | Record creation |

#### `user_roles`

| Column | Type | Description |
|---|---|---|
| user_id | UUID | Foreign key to users |
| role_id | UUID | Foreign key to roles |
| tenant_id | UUID | Foreign key to tenants |

### 2.2 Network Infrastructure

#### `sites`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| name | VARCHAR(255) | Site name |
| address | TEXT | Physical address |
| city | VARCHAR(100) | City |
| country | VARCHAR(2) | Country code |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |
| status | VARCHAR(20) | online, offline, degraded |
| agent_id | UUID | Foreign key to site_agents |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `devices`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| site_id | UUID | Foreign key to sites |
| name | VARCHAR(255) | Device name |
| vendor | VARCHAR(50) | mikrotik, ruijie, tplink, wavlink, openwrt |
| model | VARCHAR(100) | Device model |
| serial_number | VARCHAR(100) | Serial number |
| mac_address | VARCHAR(17) | MAC address |
| ip_address | INET | Management IP |
| status | VARCHAR(20) | online, offline, degraded, unknown |
| last_seen_at | TIMESTAMP | Last communication |
| uptime_seconds | BIGINT | Device uptime |
| firmware_version | VARCHAR(50) | Firmware version |
| credentials_encrypted | TEXT | Encrypted device credentials |
| adapter_config | JSONB | Vendor-specific configuration |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `device_metrics`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| device_id | UUID | Foreign key to devices |
| tenant_id | UUID | Foreign key to tenants |
| recorded_at | TIMESTAMP | Metric timestamp |
| cpu_usage | DECIMAL(5,2) | CPU percentage |
| memory_usage | DECIMAL(5,2) | Memory percentage |
| uptime_seconds | BIGINT | Device uptime |
| upload_bps | BIGINT | Upload bandwidth |
| download_bps | BIGINT | Download bandwidth |
| active_clients | INTEGER | Connected clients |
| temperature | DECIMAL(5,2) | Device temperature |
| raw_data | JSONB | Vendor-specific metrics |

#### `device_interfaces`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| device_id | UUID | Foreign key to devices |
| tenant_id | UUID | Foreign key to tenants |
| name | VARCHAR(100) | Interface name |
| type | VARCHAR(50) | ether, wlan, vlan, bridge, etc. |
| mac_address | VARCHAR(17) | MAC address |
| ip_address | INET | IP address |
| status | VARCHAR(20) | up, down, disabled |
| speed_mbps | INTEGER | Link speed |
| duplex | VARCHAR(10) | half, full |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `device_clients`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| device_id | UUID | Foreign key to devices |
| tenant_id | UUID | Foreign key to tenants |
| mac_address | VARCHAR(17) | Client MAC |
| ip_address | INET | Client IP |
| hostname | VARCHAR(255) | Client hostname |
| connected_at | TIMESTAMP | Connection time |
| last_seen_at | TIMESTAMP | Last activity |
| upload_bytes | BIGINT | Upload bytes |
| download_bytes | BIGINT | Download bytes |
| signal_strength | INTEGER | Wi-Fi signal (dBm) |
| vendor_client_id | VARCHAR(100) | Vendor-specific client ID |

### 2.3 Hotspot Management

#### `packages`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| name | VARCHAR(255) | Package name |
| description | TEXT | Package description |
| duration_minutes | INTEGER | Duration in minutes |
| price | DECIMAL(10,2) | Price in tenant currency |
| currency | VARCHAR(3) | Currency code |
| download_speed_kbps | INTEGER | Download speed limit |
| upload_speed_kbps | INTEGER | Upload speed limit |
| data_limit_mb | BIGINT | Data limit in MB |
| max_devices | INTEGER | Max simultaneous devices |
| is_active | BOOLEAN | Package active status |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `vouchers`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| package_id | UUID | Foreign key to packages |
| site_id | UUID | Foreign key to sites (nullable) |
| agent_id | UUID | Foreign key to users (agent) |
| code | VARCHAR(50) | Voucher code |
| username | VARCHAR(100) | Hotspot username |
| password | VARCHAR(100) | Hotspot password |
| status | VARCHAR(20) | unused, active, expired, revoked, suspended |
| activated_at | TIMESTAMP | Activation time |
| expires_at | TIMESTAMP | Expiration time |
| data_used_mb | BIGINT | Data consumed |
| time_used_minutes | INTEGER | Time consumed |
| max_devices | INTEGER | Device limit |
| devices_used | INTEGER | Devices connected |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `voucher_batches`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| package_id | UUID | Foreign key to packages |
| site_id | UUID | Foreign key to sites |
| agent_id | UUID | Foreign key to users |
| quantity | INTEGER | Number of vouchers |
| prefix | VARCHAR(20) | Voucher code prefix |
| status | VARCHAR(20) | generated, distributed, sold, expired |
| created_at | TIMESTAMP | Record creation |

### 2.4 Customers & Sessions

#### `customers`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| user_id | UUID | Foreign key to users (optional) |
| phone | VARCHAR(50) | Phone number |
| email | VARCHAR(255) | Email address |
| name | VARCHAR(255) | Customer name |
| status | VARCHAR(20) | active, suspended, blocked |
| total_spent | DECIMAL(12,2) | Total amount spent |
| last_purchase_at | TIMESTAMP | Last purchase |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `customer_devices`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| customer_id | UUID | Foreign key to customers |
| tenant_id | UUID | Foreign key to tenants |
| mac_address | VARCHAR(17) | Device MAC |
| device_name | VARCHAR(255) | Device name |
| last_seen_at | TIMESTAMP | Last seen |
| created_at | TIMESTAMP | Record creation |

#### `sessions`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| customer_id | UUID | Foreign key to customers |
| device_id | UUID | Foreign key to devices |
| voucher_id | UUID | Foreign key to vouchers |
| session_id_vendor | VARCHAR(100) | Vendor session ID |
| ip_address | INET | Client IP |
| mac_address | VARCHAR(17) | Client MAC |
| started_at | TIMESTAMP | Session start |
| ended_at | TIMESTAMP | Session end |
| duration_seconds | INTEGER | Session duration |
| upload_bytes | BIGINT | Upload bytes |
| download_bytes | BIGINT | Download bytes |
| status | VARCHAR(20) | active, ended, expired |

### 2.5 Payments & Billing

#### `payments`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| customer_id | UUID | Foreign key to customers |
| voucher_id | UUID | Foreign key to vouchers |
| amount | DECIMAL(10,2) | Payment amount |
| currency | VARCHAR(3) | Currency code |
| payment_method | VARCHAR(50) | ecocash, onemoney, card, cash |
| payment_provider | VARCHAR(50) | Provider name |
| transaction_id | VARCHAR(100) | Provider transaction ID |
| status | VARCHAR(20) | pending, completed, failed, refunded |
| metadata | JSONB | Provider-specific data |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `subscriptions`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| plan_id | UUID | Foreign key to subscription_plans |
| status | VARCHAR(20) | active, trialing, past_due, canceled |
| current_period_start | TIMESTAMP | Period start |
| current_period_end | TIMESTAMP | Period end |
| cancel_at_period_end | BOOLEAN | Cancel at period end |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `subscription_plans`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR(100) | Plan name |
| description | TEXT | Plan description |
| price_monthly | DECIMAL(10,2) | Monthly price |
| price_yearly | DECIMAL(10,2) | Yearly price |
| max_locations | INTEGER | Max sites |
| max_devices | INTEGER | Max devices |
| features | JSONB | Feature flags |
| is_active | BOOLEAN | Plan active |
| created_at | TIMESTAMP | Record creation |

### 2.6 Agents & Resellers

#### `agents`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| user_id | UUID | Foreign key to users |
| name | VARCHAR(255) | Agent name |
| phone | VARCHAR(50) | Phone number |
| commission_rate | DECIMAL(5,2) | Commission percentage |
| balance | DECIMAL(12,2) | Current balance |
| status | VARCHAR(20) | active, suspended |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `agent_sales`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| agent_id | UUID | Foreign key to agents |
| tenant_id | UUID | Foreign key to tenants |
| voucher_batch_id | UUID | Foreign key to voucher_batches |
| quantity | INTEGER | Vouchers sold |
| amount | DECIMAL(10,2) | Sale amount |
| commission | DECIMAL(10,2) | Commission earned |
| sold_at | TIMESTAMP | Sale time |

### 2.7 System & Audit

#### `audit_logs`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| user_id | UUID | Foreign key to users |
| action | VARCHAR(100) | Action performed |
| resource_type | VARCHAR(50) | Type of resource |
| resource_id | UUID | Resource ID |
| changes | JSONB | Before/after data |
| ip_address | INET | User IP |
| user_agent | TEXT | Browser/client info |
| created_at | TIMESTAMP | Record creation |

#### `site_agents`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| site_id | UUID | Foreign key to sites |
| name | VARCHAR(255) | Agent name |
| version | VARCHAR(50) | Agent version |
| status | VARCHAR(20) | online, offline, error |
| last_seen_at | TIMESTAMP | Last heartbeat |
| ip_address | INET | Agent IP |
| credentials_hash | VARCHAR(255) | Hashed credentials |
| created_at | TIMESTAMP | Record creation |
| updated_at | TIMESTAMP | Last update |

#### `notifications`

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary key |
| tenant_id | UUID | Foreign key to tenants |
| user_id | UUID | Foreign key to users |
| type | VARCHAR(50) | notification type |
| title | VARCHAR(255) | Notification title |
| message | TEXT | Notification body |
| data | JSONB | Additional data |
| read_at | TIMESTAMP | Read timestamp |
| created_at | TIMESTAMP | Record creation |

## 3. Indexes

```sql
-- Tenancy
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_devices_tenant_id ON devices(tenant_id);
CREATE INDEX idx_devices_site_id ON devices(site_id);
CREATE INDEX idx_vouchers_tenant_id ON vouchers(tenant_id);
CREATE INDEX idx_vouchers_code ON vouchers(code);
CREATE INDEX idx_customers_tenant_id ON customers(tenant_id);
CREATE INDEX idx_sessions_tenant_id ON sessions(tenant_id);
CREATE INDEX idx_sessions_device_id ON sessions(device_id);
CREATE INDEX idx_payments_tenant_id ON payments(tenant_id);
CREATE INDEX idx_audit_logs_tenant_id ON audit_logs(tenant_id);

-- Performance
CREATE INDEX idx_device_metrics_device_id ON device_metrics(device_id, recorded_at DESC);
CREATE INDEX idx_sessions_started_at ON sessions(started_at);
CREATE INDEX idx_vouchers_status ON vouchers(status, expires_at);
```

## 4. Row-Level Security (RLS)

```sql
-- Enable RLS on all tenant-scoped tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Example policy: users can only see their tenant's data
CREATE POLICY tenant_isolation ON users
  USING (tenant_id = current_setting('app.tenant_id')::UUID);

CREATE POLICY tenant_isolation ON devices
  USING (tenant_id = current_setting('app.tenant_id')::UUID);

-- Similar policies for all tenant-scoped tables
```

## 5. Database Functions

### Voucher Generation

```sql
CREATE OR REPLACE FUNCTION generate_voucher_code(prefix TEXT, length INT)
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INT;
BEGIN
  FOR i IN 1..length LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::INT, 1);
  END LOOP;
  RETURN prefix || result;
END;
$$ LANGUAGE plpgsql;
```

### Revenue Calculation

```sql
CREATE OR REPLACE FUNCTION calculate_tenant_revenue(p_tenant_id UUID, p_start_date TIMESTAMP, p_end_date TIMESTAMP)
RETURNS TABLE(total_revenue DECIMAL, transaction_count BIGINT) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(amount), 0) as total_revenue,
    COUNT(*) as transaction_count
  FROM payments
  WHERE tenant_id = p_tenant_id
    AND status = 'completed'
    AND created_at BETWEEN p_start_date AND p_end_date;
END;
$$ LANGUAGE plpgsql;
```

## 6. Data Retention

| Data Type | Retention Period | Notes |
|---|---|---|
| Audit logs | 2 years | Compliance requirement |
| Session logs | 1 year | Aggregated after 90 days |
| Device metrics | 90 days | Downsampled after 30 days |
| Payment records | 7 years | Financial compliance |
| Voucher records | 2 years | Business records |
| Customer data | Until deletion request | GDPR compliance |
