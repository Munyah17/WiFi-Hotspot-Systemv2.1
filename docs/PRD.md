# HotspotCloud — Product Requirements Document

## 1. Product Overview

**HotspotCloud** is a multi-tenant, multi-vendor cloud platform for managing Wi-Fi hotspot businesses. It enables internet hotspot operators, WISPs, ISPs, and network administrators to remotely manage routers, access points, customers, vouchers, payments, and network health from a single dashboard.

The platform is designed for markets like Zimbabwe, Zambia, Malawi, and Mozambique, with a focus on local payment rails (EcoCash, OneMoney, ZIPIT) and affordable subscription pricing.

### Vision

> One cloud platform. Every hotspot. Manage multiple locations and different networking brands from one account.

### Target Customers

- Starlink resellers operating public Wi-Fi hotspots
- Small internet café owners
- Schools and universities
- Lodges, hotels, and restaurants
- Shopping centres and public Wi-Fi operators
- ISPs and WISPs
- Individuals running several neighbourhood Wi-Fi hotspots

## 2. Core Modules

### 2.1 SaaS Administration

Platform owner functions for managing tenants, subscriptions, plans, and billing.

- Tenant onboarding and management
- Subscription plans and billing
- Usage metering (devices, locations, bandwidth)
- Platform health and support tools

### 2.2 Operator Self-Service Portal

The primary dashboard for hotspot business owners.

- Business registration and onboarding
- Site and device management
- Package and voucher creation
- Customer and agent management
- Payment integration configuration
- Reporting and analytics
- Troubleshooting tools

### 2.3 End-Customer Self-Service Portal

A branded portal for the operator's Wi-Fi customers.

- Purchase internet packages
- Activate and renew vouchers
- Check remaining time and data
- View transaction history
- Manage connected devices
- Request support

### 2.4 Remote Voucher Management

Centralized voucher lifecycle management.

- Generate individual and bulk vouchers
- Assign vouchers to packages, locations, and agents
- Set validity periods, data limits, bandwidth limits, device limits
- Activate, suspend, expire, and revoke vouchers
- Transfer voucher inventory between agents
- Track voucher sales and usage
- Export vouchers as PDF, CSV, and printable sheets

### 2.5 Remote Access Management

Centralized access control engine.

- Manage Wi-Fi users, hotspot accounts, and PPPoE accounts
- User profiles, access policies, bandwidth restrictions, data quotas
- Session duration and concurrent session limits
- MAC-based access rules where supported
- Remote disconnections and temporary suspensions
- Cross-location user search

### 2.6 Remote User and Customer Management

CRM-style customer management for operators.

- Customer registration and profiles
- Account status and subscription history
- Payment and voucher history
- Connected devices and session history
- Data consumption tracking
- Bulk actions (suspend, package changes)

### 2.7 Remote Monitoring and Network Visibility

Live network health and diagnostics.

- Router and AP online/offline status
- CPU, memory, uptime, and hardware health
- Interface and WAN status
- Bandwidth and traffic statistics
- Connected clients and sessions
- Latency, packet loss, and outage detection
- Network topology visualization

### 2.8 Remote Service and Maintenance

Remote device administration.

- Remote reboot
- Configuration backup and restore
- Wi-Fi SSID and password management
- Interface enable/disable
- Service restart where supported
- Firmware information and update management
- Maintenance logs and change history

### 2.9 Remote Troubleshooting

Evidence-based diagnostic workspace.

- Ping tests and latency measurements
- Packet-loss monitoring
- DNS resolution checks
- Interface diagnostics
- WAN connectivity tests
- DHCP and hotspot service status
- Historical outage analysis
- Suggested investigation steps

### 2.10 Network and Connection Management

Infrastructure configuration.

- WAN/LAN interface management
- DHCP, DNS, and IP address management
- VLANs and network segmentation
- Wireless SSIDs and security settings
- Routing, firewall, and bandwidth queues
- Access point configuration

### 2.11 Reporting and Analytics

Standalone reporting module.

- Network performance reports
- Device and site reports
- Bandwidth and customer reports
- Session and voucher reports
- Payment and revenue reports
- Maintenance and security reports
- Custom date ranges, filters, and exports (PDF, CSV, Excel)
- Scheduled report generation and email delivery

### 2.12 Payments and Financial Management

Local payment integration and financial dashboard.

- EcoCash, OneMoney, InnBucks, ZIPIT integration
- Visa and Mastercard support
- Cash voucher sales and manual confirmation
- Payment provider abstraction layer
- Operator-to-platform subscription billing
- Operator-to-customer hotspot payments
- Revenue, commission, fee, and refund tracking

### 2.13 Reseller and Agent Management

Multi-level distribution support.

- Create and manage agents
- Allocate voucher inventory
- Agent-specific dashboards
- Commission tracking
- Agent balance management
- Bulk sales and reporting

## 3. User Stories

### Operator

- As an operator, I want to add my MikroTik router and see its status so I can monitor my hotspot remotely.
- As an operator, I want to create Wi-Fi packages and generate vouchers so I can sell internet access.
- As an operator, I want to integrate EcoCash so my customers can pay automatically.
- As an operator, I want to see revenue and usage reports so I can grow my business.
- As an operator, I want to assign vouchers to agents so they can sell on my behalf.

### End Customer

- As a customer, I want to connect to Wi-Fi and see a captive portal so I can buy a package.
- As a customer, I want to pay with EcoCash and get connected automatically.
- As a customer, I want to check my remaining time and data so I know when to renew.
- As a customer, I want to view my transaction history so I can keep records.

### Platform Admin

- As a platform admin, I want to manage tenants and subscriptions so I can run the SaaS business.
- As a platform admin, I want to monitor platform health so I can ensure reliability.

## 4. Pricing Model

| Plan | Price | Locations | Devices | Features |
|---|---|---|---|---|
| Starter | $3.99/mo | 1 | 2 | Voucher management, basic analytics, customer management |
| Growth | $7.99/mo | 5 | 15 | Payment integrations, agent management, advanced analytics, remote config |
| Business | $14.99/mo | 20 | 60 | Multi-user accounts, advanced reporting, reseller management, priority support |
| Enterprise | Custom | Unlimited | Negotiated | Custom integrations, dedicated support, white-label, API access |

Additional charges may apply for SMS, payment processing, storage, and premium integrations.

## 5. MVP Scope

### Phase 1: MikroTik Foundation

- User registration and authentication
- Cloud dashboard
- Add and register MikroTik routers
- Router monitoring
- Connected user monitoring
- Hotspot user creation
- Voucher generation
- Package and bandwidth management

### Phase 2: Payments and Hotspot Automation

- Captive portal
- Package selection
- Payment integration (EcoCash/OneMoney)
- Automatic voucher activation
- Customer transaction history
- Revenue reports

### Phase 3: Multi-Vendor Integrations

- TP-Link Omada integration
- Ruijie RG-SMP+ integration
- OpenWrt agent
- Wavlink compatibility experiments
- Unified device monitoring

### Phase 4: Commercial Expansion

- Multi-location management
- Agent and reseller accounts
- Mobile application
- White-label portals
- Subscription billing
- Enterprise features

## 6. Technical Requirements

- Multi-tenant architecture with strict data isolation
- Vendor adapter/plugin architecture for device integrations
- Secure outbound device connections (no inbound router exposure)
- Encrypted credential storage
- Role-based access control (RBAC)
- Audit logging for all configuration changes
- Local payment rail integration
- Real-time monitoring and alerts
- Offline-tolerant site agents

## 7. Success Metrics

- Number of active operators
- Number of managed devices and locations
- Voucher generation and redemption volume
- Payment transaction volume
- Monthly recurring revenue (MRR)
- Customer retention rate
- Platform uptime

## 8. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Vendor API limitations | Adapter architecture, phased rollout, compatibility matrix |
| CGNAT connectivity issues | Site agent with outbound-only connections |
| Payment integration complexity | Provider abstraction, phased integration |
| Security breaches | Encryption, RBAC, audit logs, least-privilege device accounts |
| Market adoption | Affordable pricing, local payment support, self-service onboarding |
