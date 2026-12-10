export type ProjectTypeId =
  | 'web-saas'
  | 'api-distributed'
  | 'commerce-marketplace'
  | 'legacy-modernization';

export type ComplexityTierId = 'mvp' | 'growth' | 'enterprise';

export type FeatureModuleId =
  | 'auth-rbac'
  | 'billing-subscriptions'
  | 'realtime-sync'
  | 'analytics-reporting'
  | 'erp-integrations'
  | 'cicd-iac'
  | 'design-system-3d'
  | 'security-load-audit';

export type TimelinePaceId = 'flexible' | 'standard' | 'accelerated';

export type SupportPlanId = 'handover' | 'stabilization' | 'retainer';

export interface ProjectTypeOption {
  id: ProjectTypeId;
  label: string;
  summary: string;
  baseCost: number;
  baseWeeks: number;
}

export interface ComplexityTierOption {
  id: ComplexityTierId;
  label: string;
  summary: string;
  costMultiplier: number;
  weeksMultiplier: number;
  squad: string;
}

export interface FeatureModuleOption {
  id: FeatureModuleId;
  label: string;
  summary: string;
  cost: number;
  weeks: number;
}

export interface TimelinePaceOption {
  id: TimelinePaceId;
  label: string;
  summary: string;
  costMultiplier: number;
  weeksMultiplier: number;
}

export interface SupportPlanOption {
  id: SupportPlanId;
  label: string;
  summary: string;
  cost: number;
}

export interface QuoteConfig {
  projectType: ProjectTypeId;
  complexity: ComplexityTierId;
  modules: FeatureModuleId[];
  timeline: TimelinePaceId;
  support: SupportPlanId;
}

export interface QuoteLineItem {
  label: string;
  category: 'base' | 'module' | 'adjustment' | 'support';
  amount: number;
}

export interface QuoteMilestone {
  phase: string;
  percentage: number;
  amount: number;
  weekWindow: string;
}

export interface QuoteEstimate {
  subtotal: number;
  minEstimate: number;
  maxEstimate: number;
  estimatedWeeksMin: number;
  estimatedWeeksMax: number;
  squad: string;
  lineItems: QuoteLineItem[];
  milestones: QuoteMilestone[];
}

export interface ProjectRequestInput {
  fullName: string;
  email: string;
  phone?: string;
  company: string;
  budgetTarget: string;
  requirements: string;
  config: QuoteConfig;
}

export interface ValidationErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  requirements?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrors;
}

export type QuoteStatus = 'new' | 'in_review' | 'proposal_sent' | 'approved';

export const QUOTE_STATUS_OPTIONS: { id: QuoteStatus; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'in_review', label: 'In Review' },
  { id: 'proposal_sent', label: 'Proposal Sent' },
  { id: 'approved', label: 'Approved' },
];

export function isValidQuoteStatus(value: unknown): value is QuoteStatus {
  return (
    value === 'new' ||
    value === 'in_review' ||
    value === 'proposal_sent' ||
    value === 'approved'
  );
}

export interface SavedQuoteRecord {
  id: string;
  reference: string;
  createdAt: string;
  updatedAt?: string;
  status?: QuoteStatus;
  fullName: string;
  email: string;
  phone?: string;
  company: string;
  budgetTarget: string;
  requirements: string;
  config: QuoteConfig;
  estimate: QuoteEstimate;
  persistedOnServer?: boolean;
}

export interface ContactInquiryInput {
  name: string;
  email: string;
  phone?: string;
  message: string;
}

export interface ContactInquiryErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

export interface ContactInquiryRecord {
  id: string;
  reference: string;
  createdAt: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
}

export const PROJECT_TYPES: ProjectTypeOption[] = [
  {
    id: 'web-saas',
    label: 'Web Application & SaaS',
    summary: 'Multi-tenant web app, REST/GraphQL API backend, and relational database.',
    baseCost: 35000,
    baseWeeks: 5,
  },
  {
    id: 'api-distributed',
    label: 'API & Distributed Backend',
    summary: 'High-throughput services, event pipelines, and low-latency data stores.',
    baseCost: 30000,
    baseWeeks: 4,
  },
  {
    id: 'commerce-marketplace',
    label: 'Commerce & Marketplace',
    summary: 'Custom storefront, UPI/card checkout, inventory, and vendor workflows.',
    baseCost: 45000,
    baseWeeks: 6,
  },
  {
    id: 'legacy-modernization',
    label: 'Platform Modernization',
    summary: 'Incremental migration, cloud refactor, and zero-downtime cutover.',
    baseCost: 38000,
    baseWeeks: 5,
  },
];

export const COMPLEXITY_TIERS: ComplexityTierOption[] = [
  {
    id: 'mvp',
    label: 'Focused MVP',
    summary: 'Essential workflows shipped cleanly to launch fast and validate demand.',
    costMultiplier: 1.0,
    weeksMultiplier: 1.0,
    squad: '1 Lead Full-Stack Engineer, 1 UI/UX Designer',
  },
  {
    id: 'growth',
    label: 'Production Growth',
    summary: 'High availability, automated monitoring, and scalable team workflows.',
    costMultiplier: 1.25,
    weeksMultiplier: 1.2,
    squad: '1 Principal Architect, 2 Full-Stack Engineers, 1 Product Designer',
  },
  {
    id: 'enterprise',
    label: 'Enterprise Multi-Region',
    summary: 'Compliance controls, multi-region failover, and dedicated SRE automation.',
    costMultiplier: 1.6,
    weeksMultiplier: 1.45,
    squad: '1 Principal Architect, 2 Senior Engineers, 1 DevOps SRE, 1 Product Designer',
  },
];

export const FEATURE_MODULES: FeatureModuleOption[] = [
  {
    id: 'auth-rbac',
    label: 'Login, Auth & Role Access',
    summary: 'OTP/SSO sign-in, admin & staff roles, tenant isolation, and audit logs.',
    cost: 5000,
    weeks: 0.5,
  },
  {
    id: 'billing-subscriptions',
    label: 'UPI, Razorpay & GST Billing',
    summary: 'UPI/Razorpay/Stripe checkout, subscriptions, webhooks, and GST invoices.',
    cost: 7000,
    weeks: 1.0,
  },
  {
    id: 'realtime-sync',
    label: 'Live Updates & WebSockets',
    summary: 'Real-time dashboards, live notifications, chat, and instant state sync.',
    cost: 9000,
    weeks: 1.0,
  },
  {
    id: 'analytics-reporting',
    label: 'Analytics & Custom Reports',
    summary: 'Interactive KPI charts, Excel/CSV exports, and automated summary reports.',
    cost: 6000,
    weeks: 0.5,
  },
  {
    id: 'erp-integrations',
    label: 'WhatsApp, Tally & ERP Bridges',
    summary: 'WhatsApp alerts, Tally/Zoho/ERP connectors, and queue-backed webhooks.',
    cost: 8000,
    weeks: 1.0,
  },
  {
    id: 'cicd-iac',
    label: 'Cloud Hosting & Auto CI/CD',
    summary: 'AWS/GCP deployment setup, SSL, automated backups, and zero-downtime deploys.',
    cost: 4500,
    weeks: 0.5,
  },
  {
    id: 'design-system-3d',
    label: 'Custom UI System & 3D Visuals',
    summary: 'Tailored component library, responsive polish, and interactive WebGL views.',
    cost: 11000,
    weeks: 1.5,
  },
  {
    id: 'security-load-audit',
    label: 'Load Testing & Security Hardening',
    summary: 'OWASP verification, stress benchmarks, and penetration remediation.',
    cost: 6000,
    weeks: 0.5,
  },
];

export const TIMELINE_PACES: TimelinePaceOption[] = [
  {
    id: 'flexible',
    label: 'Flexible Schedule',
    summary: 'Relaxed sprint cadence (-6% fee discount) for non-urgent launches.',
    costMultiplier: 0.94,
    weeksMultiplier: 1.2,
  },
  {
    id: 'standard',
    label: 'Standard Delivery',
    summary: 'Balanced weekly sprints with transparent milestone demos.',
    costMultiplier: 1.0,
    weeksMultiplier: 1.0,
  },
  {
    id: 'accelerated',
    label: 'Accelerated Launch',
    summary: 'Parallel engineering track (+15% priority capacity) for tight deadlines.',
    costMultiplier: 1.15,
    weeksMultiplier: 0.78,
  },
];

export const SUPPORT_PLANS: SupportPlanOption[] = [
  {
    id: 'handover',
    label: 'Documentation & Handover',
    summary: 'Full source code transfer, deployment docs, and team walkthrough.',
    cost: 0,
  },
  {
    id: 'stabilization',
    label: '90-Day Stabilization Window',
    summary: 'Post-launch monitoring, priority bug fixes, and performance tuning.',
    cost: 6500,
  },
  {
    id: 'retainer',
    label: 'Dedicated Engineering Retainer',
    summary: 'Ongoing feature updates, uptime SLA monitoring, and quarterly upgrades.',
    cost: 12000,
  },
];

export const DEFAULT_QUOTE_CONFIG: QuoteConfig = {
  projectType: 'web-saas',
  complexity: 'growth',
  modules: ['auth-rbac', 'cicd-iac'],
  timeline: 'standard',
  support: 'stabilization',
};

function roundToNearest(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function calculateCustomQuote(config: QuoteConfig): QuoteEstimate {
  const project =
    PROJECT_TYPES.find((item) => item.id === config.projectType) ?? PROJECT_TYPES[0];
  const tier =
    COMPLEXITY_TIERS.find((item) => item.id === config.complexity) ?? COMPLEXITY_TIERS[0];
  const pace =
    TIMELINE_PACES.find((item) => item.id === config.timeline) ?? TIMELINE_PACES[1];
  const support =
    SUPPORT_PLANS.find((item) => item.id === config.support) ?? SUPPORT_PLANS[0];

  const uniqueModules = Array.from(new Set(config.modules));
  const selectedModules = FEATURE_MODULES.filter((mod) =>
    uniqueModules.includes(mod.id),
  );

  const scaledBaseCost = roundToNearest(project.baseCost * tier.costMultiplier, 1000);
  const modulesTotalCost = selectedModules.reduce((acc, mod) => acc + mod.cost, 0);
  const engineeringTotalBeforePace = scaledBaseCost + modulesTotalCost;

  const paceAdjustment = roundToNearest(
    engineeringTotalBeforePace * (pace.costMultiplier - 1),
    500,
  );

  const subtotal = engineeringTotalBeforePace + paceAdjustment + support.cost;

  // Tight, transparent +/- 5% scoping band rounded to ₹1,000 increments (minimal margin spread)
  const minEstimate = roundToNearest(subtotal * 0.95, 1000);
  const maxEstimate = Math.max(
    minEstimate + 5000,
    roundToNearest(subtotal * 1.05, 1000),
  );

  const rawWeeks =
    (project.baseWeeks * tier.weeksMultiplier +
      selectedModules.reduce((acc, mod) => acc + mod.weeks, 0)) *
    pace.weeksMultiplier;

  const estimatedWeeksMin = Math.max(3, Math.floor(rawWeeks));
  const estimatedWeeksMax = Math.max(estimatedWeeksMin + 2, Math.ceil(rawWeeks * 1.18));

  const lineItems: QuoteLineItem[] = [
    {
      label: `${project.label} (${tier.label})`,
      category: 'base',
      amount: scaledBaseCost,
    },
    ...selectedModules.map((mod) => ({
      label: mod.label,
      category: 'module' as const,
      amount: mod.cost,
    })),
  ];

  if (paceAdjustment !== 0) {
    lineItems.push({
      label:
        paceAdjustment > 0
          ? `${pace.label} (+15% priority sprint track)`
          : `${pace.label} (-6% flexible cadence)`,
      category: 'adjustment',
      amount: paceAdjustment,
    });
  }

  if (support.cost > 0) {
    lineItems.push({
      label: support.label,
      category: 'support',
      amount: support.cost,
    });
  }

  const discoveryEnd = Math.max(1, Math.round(estimatedWeeksMin * 0.25));
  const buildEnd = Math.max(discoveryEnd + 2, Math.round(estimatedWeeksMin * 0.78));

  const discoveryAmount = roundToNearest(subtotal * 0.25, 500);
  const buildAmount = roundToNearest(subtotal * 0.45, 500);
  const launchAmount = subtotal - discoveryAmount - buildAmount;

  const milestones: QuoteMilestone[] = [
    {
      phase: '01. Architecture & Technical Blueprint',
      percentage: 25,
      amount: discoveryAmount,
      weekWindow: `Weeks 1–${discoveryEnd}`,
    },
    {
      phase: '02. Core Systems & Interface Build',
      percentage: 45,
      amount: buildAmount,
      weekWindow: `Weeks ${discoveryEnd + 1}–${buildEnd}`,
    },
    {
      phase: '03. Hardening, QA & Production Launch',
      percentage: 30,
      amount: launchAmount,
      weekWindow: `Weeks ${buildEnd + 1}–${estimatedWeeksMax}`,
    },
  ];

  return {
    subtotal,
    minEstimate,
    maxEstimate,
    estimatedWeeksMin,
    estimatedWeeksMax,
    squad: tier.squad,
    lineItems,
    milestones,
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGIT_PATTERN = /^\+?[0-9\s\-()]{10,18}$/;

export function validateProjectRequest(input: ProjectRequestInput): ValidationResult {
  const errors: ValidationErrors = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Enter your full name (at least 2 characters).';
  }

  if (!input.email.trim()) {
    errors.email = 'Enter a work email address so we can send your technical brief.';
  } else if (!EMAIL_PATTERN.test(input.email.trim())) {
    errors.email = 'Enter a valid email address (for example, name@company.in).';
  }

  if (input.phone && input.phone.trim()) {
    const digitsOnly = input.phone.replace(/\D/g, '');
    if (!PHONE_DIGIT_PATTERN.test(input.phone.trim()) || digitsOnly.length < 10) {
      errors.phone = 'Enter a valid 10-digit phone or WhatsApp number (e.g. +91 98402 41890).';
    }
  }

  if (!input.requirements.trim() || input.requirements.trim().length < 15) {
    errors.requirements =
      'Describe your project goals, features, or target users (at least 15 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateContactInquiry(input: ContactInquiryInput): {
  valid: boolean;
  errors: ContactInquiryErrors;
} {
  const errors: ContactInquiryErrors = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your name.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email.trim() || !emailPattern.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (input.phone && input.phone.trim().length > 0) {
    const digits = input.phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      errors.phone = 'Enter a valid phone or WhatsApp number.';
    }
  }

  if (!input.message.trim() || input.message.trim().length < 10) {
    errors.message = 'Please enter a brief message (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateQuoteReference(seedTimestamp: number = Date.now()): string {
  const year = new Date(seedTimestamp).getFullYear();
  const suffix = String(seedTimestamp % 10000).padStart(4, '0');
  return `CX-${year}-${suffix}`;
}

export function generateInquiryReference(seedTimestamp: number = Date.now()): string {
  const year = new Date(seedTimestamp).getFullYear();
  const suffix = String(seedTimestamp % 10000).padStart(4, '0');
  return `INQ-${year}-${suffix}`;
}

export function formatCurrency(amount: number): string {
  const prefix = amount < 0 ? '-' : '';
  return `${prefix}₹${Math.abs(amount).toLocaleString('en-IN')}`;
}

export function formatQuoteAsText(record: SavedQuoteRecord): string {
  const lines = [
    `CLINTEX — CUSTOM ENGINEERING QUOTE BRIEF`,
    `Reference: ${record.reference}`,
    `Generated: ${new Date(record.createdAt).toLocaleString('en-IN')}`,
    ``,
    `CLIENT DETAILS`,
    `Name: ${record.fullName}`,
    `Email: ${record.email}`,
    ...(record.phone ? [`Phone / WhatsApp: ${record.phone}`] : []),
    `Company: ${record.company || 'Not specified'}`,
    `Target Budget: ${record.budgetTarget || 'Flexible'}`,
    ``,
    `ESTIMATED INVESTMENT & DELIVERY (INR)`,
    `Estimated Range: ${formatCurrency(record.estimate.minEstimate)} – ${formatCurrency(record.estimate.maxEstimate)}`,
    `Standard Baseline: ${formatCurrency(record.estimate.subtotal)}`,
    `Projected Timeline: ${record.estimate.estimatedWeeksMin}–${record.estimate.estimatedWeeksMax} weeks`,
    `Assigned Squad: ${record.estimate.squad}`,
    ``,
    `ITEMIZED SCOPE BREAKDOWN`,
    ...record.estimate.lineItems.map(
      (item) => `- ${item.label}: ${formatCurrency(item.amount)}`,
    ),
    ``,
    `MILESTONE SCHEDULE`,
    ...record.estimate.milestones.map(
      (m) =>
        `- ${m.phase} (${m.weekWindow}) — ${m.percentage}% (${formatCurrency(m.amount)})`,
    ),
    ``,
    `SUBMITTED SOFTWARE REQUIREMENTS`,
    record.requirements,
    ``,
    `STUDIO CONTACT`,
    `Clintex · Salem, Tamil Nadu, India`,
    `Email: hello@clintex.in · Phone: +91 98402 41890`,
  ];
  return lines.join('\n');
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatQuoteAsPrintableHtml(record: SavedQuoteRecord): string {
  const lineRows = record.estimate.lineItems
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.label)}</td><td style="text-align:right;font-family:monospace;">${escapeHtml(formatCurrency(item.amount))}</td></tr>`,
    )
    .join('');

  const milestoneRows = record.estimate.milestones
    .map(
      (m) =>
        `<tr><td>${escapeHtml(m.phase)}<div style="font-size:12px;color:#555;">${escapeHtml(m.weekWindow)} · ${m.percentage}%</div></td><td style="text-align:right;font-family:monospace;">${escapeHtml(formatCurrency(m.amount))}</td></tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Clintex Proposal — ${escapeHtml(record.reference)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #111827; max-width: 780px; margin: 40px auto; padding: 0 24px; line-height: 1.55; }
    header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #111827; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { font-size: 22px; margin: 0; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: #374151; margin: 28px 0 10px; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
    .meta { font-family: monospace; font-size: 13px; color: #4b5563; }
    .highlight { background: #f9fafb; border: 1px solid #e5e7eb; padding: 16px 20px; border-radius: 8px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
    .price { font-family: monospace; font-size: 22px; font-weight: 700; color: #111827; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    td { padding: 8px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
    .total td { border-top: 2px solid #111827; border-bottom: none; font-weight: 700; padding-top: 12px; }
    footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Clintex — Engineering Quote Brief</h1>
      <div style="font-size:13px;color:#4b5563;">Salem, Tamil Nadu, India · hello@clintex.in · +91 98402 41890</div>
    </div>
    <div class="meta">${escapeHtml(record.reference)}<br/>${escapeHtml(new Date(record.createdAt).toLocaleDateString('en-IN'))}</div>
  </header>

  <div class="highlight">
    <div>
      <div style="font-size:12px;color:#6b7280;">Estimated Investment (INR)</div>
      <div class="price">${escapeHtml(formatCurrency(record.estimate.minEstimate))} – ${escapeHtml(formatCurrency(record.estimate.maxEstimate))}</div>
      <div style="font-size:13px;color:#4b5563;">Delivery: ${record.estimate.estimatedWeeksMin}–${record.estimate.estimatedWeeksMax} weeks · ${escapeHtml(record.estimate.squad)}</div>
    </div>
    <div style="font-size:13px;">
      <strong>Prepared For:</strong> ${escapeHtml(record.fullName)}<br/>
      ${record.company ? `<strong>Organization:</strong> ${escapeHtml(record.company)}<br/>` : ''}
      <strong>Email:</strong> ${escapeHtml(record.email)}<br/>
      ${record.phone ? `<strong>Phone:</strong> ${escapeHtml(record.phone)}` : ''}
    </div>
  </div>

  <h2>Itemized Scope Breakdown</h2>
  <table>
    <tbody>
      ${lineRows}
      <tr class="total">
        <td>Standard Baseline Calculation</td>
        <td style="text-align:right;font-family:monospace;">${escapeHtml(formatCurrency(record.estimate.subtotal))}</td>
      </tr>
    </tbody>
  </table>

  <h2>Suggested Milestone Schedule</h2>
  <table><tbody>${milestoneRows}</tbody></table>

  <h2>Submitted Requirements</h2>
  <p style="white-space:pre-wrap;font-size:14px;background:#f9fafb;padding:14px;border-radius:6px;border:1px solid #e5e7eb;">${escapeHtml(record.requirements)}</p>

  <footer>Generated via Clintex Interactive Quote Studio. Valid for 30 days from issue date.</footer>
</body>
</html>`;
}
