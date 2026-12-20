'use client';

import Link from 'next/link';
import { Wifi, ArrowLeft } from 'lucide-react';

const sections = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    body: [
      'By creating an account or using HotspotCloud ("the Service"), you agree to these Terms & Conditions. If you are using the Service on behalf of a business, you confirm you have authority to bind that business to these terms.',
      'We may update these terms from time to time. Continued use of the Service after changes take effect constitutes acceptance of the revised terms.',
    ],
  },
  {
    id: 'service',
    title: '2. The Service',
    body: [
      'HotspotCloud is a multi-tenant cloud platform for managing Wi-Fi hotspot infrastructure — including router provisioning, voucher generation, payments, agents, and reporting — across supported vendors such as MikroTik, Ruijie, TP-Link, Wavlink and OpenWrt.',
      'You are responsible for the lawful operation of your hotspots, including compliance with local telecommunications, licensing, and data-protection regulations in the territories where you operate.',
    ],
  },
  {
    id: 'plans',
    title: '3. Plans & Billing',
    body: [
      'The Service is billed per terminal (router) on a monthly subscription, or via the one-time Lifetime plan. Current tiers:',
      '• Basic — $10/month: 1 router\n• Business — $20/month: 2–15 routers\n• Enterprise — $50/month: 16–100 routers\n• Custom — negotiated for large fleets or special requirements\n• Lifetime — $500 once-off: unlimited routers, subject to the Fair Usage Policy below',
      'Every plan begins with a single 14-day free trial, available once per business. There is no ongoing free plan — after the trial ends, continued use requires a paid subscription.',
      'Subscriptions renew automatically each billing cycle. Router counts are measured at the end of each cycle; exceeding your tier requires an upgrade. All fees are non-refundable except where required by law.',
      'Anti-abuse: routers enrolled during a trial are permanently recorded in a global device registry by hardware fingerprint (MAC address or serial number). A device that has been used on a trial can never be enrolled on another trial, under any account. Devices previously trialed remain fully usable on paid plans.',
    ],
  },
  {
    id: 'fair-usage',
    title: '4. Fair Usage Policy (Lifetime Plan)',
    body: [
      'The Lifetime plan is sold as "unlimited routers" and is intended for the normal operation of a single business\'s hotspot fleet. To keep the plan sustainable, the following fair-usage thresholds apply:',
      '• Up to 200 registered routers\n• Up to 2,000 concurrent hotspot sessions\n• Up to 50,000 vouchers generated per rolling 30-day period\n• Reporting history retained for up to 12 months\n• Standard per-device API rate limits\n• Resale, sublicensing, or white-labelling of the Service to third parties is not permitted on the Lifetime plan',
      'If your usage approaches these thresholds we will notify you in advance (typically at 80% utilisation). If your needs consistently exceed them, we will ask you to move to a Custom contract within 30 days. Your $500 Lifetime payment is credited in full toward the first term of that contract. We do not disconnect service without notice.',
    ],
  },
  {
    id: 'acceptable-use',
    title: '5. Acceptable Use',
    body: [
      'You may not use the Service to: operate unlawful content filtering or interception; resell access without a Custom agreement; probe or attack the platform or other tenants; or circumvent plan limits, metering, or authentication.',
      'We may suspend accounts engaged in abuse, fraud, or activity that degrades the Service for other tenants.',
    ],
  },
  {
    id: 'data',
    title: '6. Data & Privacy',
    body: [
      'You retain ownership of your tenant data — sites, devices, vouchers, customers and payment records. We process this data only to provide the Service and do not sell it.',
      'End-user data collected through your captive portals is your responsibility. You must provide any legally required notices to your hotspot users.',
    ],
  },
  {
    id: 'liability',
    title: '7. Service Levels & Liability',
    body: [
      'We target 99.9% platform availability but do not guarantee uninterrupted service. Scheduled maintenance is announced in advance where possible.',
      'To the maximum extent permitted by law, our total liability is limited to the fees you paid in the 12 months preceding the claim (or, for Lifetime plans, the $500 purchase price). We are not liable for indirect losses, lost revenue, or downtime of your own network equipment or upstream connectivity.',
    ],
  },
  {
    id: 'termination',
    title: '8. Termination',
    body: [
      'You may cancel a subscription at any time; service continues until the end of the current billing period. We may terminate accounts for material breach of these terms after notice.',
      'On termination, tenant data is retained for 30 days to allow export, then permanently deleted.',
    ],
  },
  {
    id: 'contact',
    title: '9. Contact',
    body: [
      'Questions about these terms: sales@hotspotcloud.com.',
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="HotspotCloud home">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 shadow-sm">
              <Wifi size={17} className="text-white" />
            </div>
            <span className="font-display text-[15px] font-semibold tracking-tight">HotspotCloud</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12.5px] font-medium text-muted shadow-sm transition-colors hover:bg-raised hover:text-foreground"
          >
            <ArrowLeft size={13} /> Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-[28px] font-semibold tracking-tight">Terms &amp; Conditions</h1>
        <p className="mt-2 text-sm text-muted">Last updated: December 2026</p>

        <div className="mt-10 space-y-10">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-24">
              <h2 className="font-display text-[17px] font-semibold tracking-tight text-foreground">
                {s.title}
              </h2>
              <div className="mt-3 space-y-3">
                {s.body.map((p, i) => (
                  <p
                    key={i}
                    className={`text-[14px] leading-relaxed text-muted ${
                      p.startsWith('•') ? 'whitespace-pre-line' : ''
                    }`}
                  >
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
