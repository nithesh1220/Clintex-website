import type {
  ComplexityTierId,
  FeatureModuleId,
  ProjectTypeId,
} from '../utils/quoteEngine';

export interface StudioMetric {
  value: string;
  label: string;
  context: string;
}

export interface StudioService {
  index: string;
  id: string;
  title: string;
  summary: string;
  deliverables: string[];
  stack: string[];
  span: 'wide' | 'standard';
  presetProjectType: ProjectTypeId;
  presetModules: FeatureModuleId[];
}

export type PortfolioCategory = 'all' | 'fintech' | 'saas' | 'infrastructure';

export interface CaseStudy {
  id: string;
  title: string;
  client: string;
  sector: string;
  category: Exclude<PortfolioCategory, 'all'>;
  year: string;
  duration: string;
  headlineMetric: string;
  secondaryMetric: string;
  summary: string;
  challenge: string;
  architecture: string;
  outcomes: string[];
  stack: string[];
  imageUrl: string;
  imageAlt: string;
  presetProjectType: ProjectTypeId;
  presetComplexity: ComplexityTierId;
  presetModules: FeatureModuleId[];
}

export interface ClientTestimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  organization: string;
  engagement: string;
  measuredOutcome: string;
  caseStudyId: string;
}

export interface ConsumerProjectPreset {
  id: string;
  label: string;
  summary: string;
  projectType: ProjectTypeId;
  complexity: ComplexityTierId;
  defaultModules: FeatureModuleId[];
  sampleBrief: string;
}

export interface StudioAboutInfo {
  lines: string[];
  founderName: string;
  founderRole: string;
  companyEmail: string;
  companyPhone: string;
  companyPhoneHref: string;
  location: string;
}

export const STUDIO_ABOUT: StudioAboutInfo = {
  lines: [
    'Clintex is a full-stack software engineering studio focused on building dependable, production-ready web platforms, commerce storefronts, and cloud APIs.',
    'We work directly with Indian startups, growing businesses, and global product teams—keeping engineering transparent, fast, and free from inflated agency markups.',
    'Every system we ship is architected from clean source code with UPI-ready billing, responsive interfaces, automated deployments, and complete ownership handover.',
    'Whether you need a focused MVP or a custom operational platform, we scope only what your business actually needs and deliver on predictable weekly milestones.',
  ],
  founderName: 'NITHESH K.B',
  founderRole: 'Founder & Principal Architect',
  companyEmail: 'hello@clintex.in',
  companyPhone: '+91 98402 41890',
  companyPhoneHref: 'tel:+919840241890',
  location: 'Salem, Tamil Nadu, India',
};

export const HERO_METRICS: StudioMetric[] = [
  {
    value: '42',
    label: 'Production Launches',
    context: 'Shipped across Indian fintech, commerce & B2B SaaS since 2021',
  },
  {
    value: '99.98%',
    label: 'Median API Uptime',
    context: 'Measured across active client clusters over trailing 12 months',
  },
  {
    value: '38ms',
    label: 'India P95 Latency',
    context: 'Mumbai & Hyderabad edge-routed read paths for live workloads',
  },
  {
    value: '6 wks',
    label: 'Avg. MVP to Launch',
    context: 'From technical scope approval to first live customer traffic',
  },
];

export const STUDIO_SERVICES: StudioService[] = [
  {
    index: '01',
    id: 'platform-architecture',
    title: 'Distributed Backends & API Platforms',
    summary:
      'Fault-tolerant microservices, idempotent UPI/payment ledgers, and REST or GraphQL APIs designed to handle high-volume Indian traffic without schema rewrites.',
    deliverables: [
      'Domain-driven service boundaries and OpenAPI contracts',
      'PostgreSQL performance indexing, partitioning, and read replicas',
      'Event-driven workers with dead-letter recovery and tracing',
    ],
    stack: ['TypeScript', 'Go', 'PostgreSQL', 'Redis', 'Kafka'],
    span: 'wide',
    presetProjectType: 'api-distributed',
    presetModules: ['auth-rbac', 'erp-integrations', 'security-load-audit'],
  },
  {
    index: '02',
    id: 'product-interfaces',
    title: 'Production Web Applications',
    summary:
      'Accessible, fast React and TypeScript interfaces built with strict component architecture, instant mobile responsiveness, and clear typographic hierarchy.',
    deliverables: [
      'Design systems with WCAG AA keyboard and mobile touch parity',
      'Sub-100ms interaction latency on dense operational tables',
      'Real-time collaborative editing and live WebSocket dashboards',
    ],
    stack: ['React 19', 'TypeScript', 'Tailwind CSS', 'WebSockets', 'Three.js'],
    span: 'standard',
    presetProjectType: 'web-saas',
    presetModules: ['design-system-3d', 'realtime-sync'],
  },
  {
    index: '03',
    id: 'cloud-infrastructure',
    title: 'Cloud Infrastructure & DevOps Automation',
    summary:
      'Repeatable cloud deployments across Mumbai and Hyderabad regions, automated backups, and zero-downtime release pipelines built in from week one.',
    deliverables: [
      'Automated cloud provisioning across AWS, GCP, and Docker',
      'Zero-downtime preview environments and canary rollouts',
      'Structured logs, uptime alerts, and disaster recovery drills',
    ],
    stack: ['Terraform', 'Kubernetes', 'Docker', 'GitHub Actions', 'OpenTelemetry'],
    span: 'standard',
    presetProjectType: 'api-distributed',
    presetModules: ['cicd-iac', 'security-load-audit'],
  },
  {
    index: '04',
    id: 'commerce-data',
    title: 'Custom Commerce & GST Billing Platforms',
    summary:
      'Headless storefronts, Razorpay/UPI checkout flows, and Tally/ERP inventory pipelines that unify online orders with warehouse and GST operations.',
    deliverables: [
      'UPI, Razorpay & Stripe checkout with automated GST invoicing',
      'Sub-second catalog search and real-time inventory locking',
      'WhatsApp order alerts and verifiable finance audit trails',
    ],
    stack: ['Node.js', 'Razorpay', 'PostgreSQL', 'React', 'GraphQL'],
    span: 'wide',
    presetProjectType: 'commerce-marketplace',
    presetModules: ['billing-subscriptions', 'analytics-reporting', 'erp-integrations'],
  },
  {
    index: '05',
    id: 'legacy-modernization',
    title: 'Legacy Modernization & Architecture Audits',
    summary:
      'Incremental migration of slow legacy software into clean, maintainable TypeScript and Node.js services without halting daily business operations.',
    deliverables: [
      'Codebase health assessment, bottleneck profiling, and security review',
      'Phased routing and safe zero-downtime database cutover plans',
      'Team enablement, automated test suites, and clean source handover',
    ],
    stack: ['Architecture Review', 'Load Testing', 'Zero-Downtime Migration', 'CI/CD'],
    span: 'standard',
    presetProjectType: 'legacy-modernization',
    presetModules: ['cicd-iac', 'security-load-audit'],
  },
];

export const PORTFOLIO_CASE_STUDIES: CaseStudy[] = [
  {
    id: 'kaveripay-clearing',
    title: 'KaveriPay UPI & Treasury Settlement Engine',
    client: 'KaveriPay Technologies · Bengaluru',
    sector: 'Indian FinTech & UPI',
    category: 'fintech',
    year: '2026',
    duration: '12 weeks',
    headlineMetric: '₹2,400 Cr Annual UPI Volume',
    secondaryMetric: '-64% Reconciliation Latency',
    summary:
      'Re-architected a high-throughput merchant UPI settlement ledger and real-time finance console serving 1,800+ Indian B2B merchants.',
    challenge:
      'End-of-day bank payout reconciliation regularly stalled during peak festival sales, forcing finance operators to resolve ledger mismatches manually in spreadsheets.',
    architecture:
      'Replaced overnight batch scripts with an append-only double-entry PostgreSQL core, Go settlement workers, idempotent NPCI/bank webhook adapters, and a live React operator workbench.',
    outcomes: [
      'Cut payout reconciliation latency by 64% within 90 days of production launch',
      'Processed ₹2,400 Cr in verified merchant settlements with zero duplicate postings',
      'Reduced manual finance exception handling from 18 hours to under 2 hours per week',
    ],
    stack: ['Go', 'TypeScript', 'PostgreSQL', 'React', 'Kafka'],
    imageUrl: '/src/assets/images/real_india_fintech_devs.jpg',
    imageAlt:
      'Real Indian software developers working at laptops on a wooden engineering workstation in India',
    presetProjectType: 'api-distributed',
    presetComplexity: 'growth',
    presetModules: ['auth-rbac', 'analytics-reporting', 'erp-integrations', 'security-load-audit'],
  },
  {
    id: 'deccan-cloud',
    title: 'Deccan Cloud Edge Telemetry & Fleet Fabric',
    client: 'Deccan Cloud Systems · Hyderabad',
    sector: 'Cloud Infrastructure',
    category: 'infrastructure',
    year: '2025',
    duration: '10 weeks',
    headlineMetric: '4.2x Faster Deploy Cadence',
    secondaryMetric: '1.1M Events/Sec Sustained',
    summary:
      'Built a multi-zone infrastructure control plane and live telemetry pipeline monitoring 14,000 compute nodes across Mumbai, Chennai, and Hyderabad.',
    challenge:
      'Infrastructure teams lacked unified health visibility across Indian data center zones, and manual server scripts caused 40-minute deployment windows.',
    architecture:
      'Engineered an ingest pipeline in Go backed by ClickHouse time-series storage, Terraform cluster automation, and a low-latency fleet dashboard with automated rollback alerts.',
    outcomes: [
      'Increased production deployment frequency by 4.2x with automated canary rollbacks',
      'Sustained 1.1M telemetry events per second at 38ms P95 query latency',
      'Cut provisioning time for new enterprise tenant clusters from 4 days to 18 minutes',
    ],
    stack: ['Go', 'ClickHouse', 'Terraform', 'React', 'OpenTelemetry'],
    imageUrl: '/src/assets/images/real_india_cloud_team.jpg',
    imageAlt:
      'Real Indian engineers collaborating across desktop workstations inside an Indian computing and software engineering center',
    presetProjectType: 'api-distributed',
    presetComplexity: 'enterprise',
    presetModules: ['realtime-sync', 'analytics-reporting', 'cicd-iac', 'security-load-audit'],
  },
  {
    id: 'vastracraft-commerce',
    title: 'VastraCraft B2B Handloom & Textile Commerce',
    client: 'VastraCraft Looms · Salem & Chennai',
    sector: 'B2B Textile Commerce',
    category: 'saas',
    year: '2025',
    duration: '8 weeks',
    headlineMetric: '+118% Wholesale Order Volume',
    secondaryMetric: '0.8s UPI & GST Checkout',
    summary:
      'Delivered a custom wholesale silk & handloom ordering portal with tiered dealer pricing, Tally inventory sync, and instant GST invoice generation.',
    challenge:
      'Retail boutiques across India had to wait two days for WhatsApp/PDF price quotes because the legacy catalog could not model lot-wise pricing or live loom stock.',
    architecture:
      'Built a fast React & Node.js B2B storefront synced bidirectionally with Tally ERP and WhatsApp order notifications, paired with instant Razorpay UPI & credit-line checkout.',
    outcomes: [
      'Grew self-serve B2B wholesale order volume by 118% in two quarters',
      'Maintained sub-second cart pricing across 28,000 fabric SKUs and dealer tiers',
      'Eliminated 80% of manual order-entry calls for the sales operations desk',
    ],
    stack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Razorpay'],
    imageUrl: '/src/assets/images/real_india_salem_weaver.jpg',
    imageAlt:
      'Real Tamil Nadu handloom silk weaver from Mecheri, Salem district weaving emerald silk yarn at a traditional wooden loom',
    presetProjectType: 'commerce-marketplace',
    presetComplexity: 'growth',
    presetModules: ['auth-rbac', 'billing-subscriptions', 'erp-integrations'],
  },
  {
    id: 'arogyagrid-diagnostics',
    title: 'ArogyaGrid Diagnostic & Hospital Operations Suite',
    client: 'ArogyaGrid Diagnostics · Chennai',
    sector: 'Healthcare & Diagnostics SaaS',
    category: 'saas',
    year: '2026',
    duration: '11 weeks',
    headlineMetric: '-51% Report Turnaround Time',
    secondaryMetric: '100% Audit Trail Parity',
    summary:
      'Designed and built a multi-branch diagnostic center platform connecting 140 labs across South India with automated patient WhatsApp reports and role permissions.',
    challenge:
      'Branch coordinators relied on fragmented desktop tools and spreadsheets, delaying sample tracking and patient report delivery during high-volume morning shifts.',
    architecture:
      'Shipped a role-isolated web application with real-time lab status queues, offline-resilient intake forms, automated PDF report dispatch, and district-level analytics.',
    outcomes: [
      'Cut diagnostic sample-to-report turnaround by 51% across 140 participating branches',
      'Automated 94% of patient report notifications directly via WhatsApp and email',
      'Achieved 96% daily active adoption among lab technicians within 30 days',
    ],
    stack: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker'],
    imageUrl: '/src/assets/images/real_india_diagnostics_lab.jpg',
    imageAlt:
      'Real clinical pathology technician in an accredited Indian diagnostic laboratory loading sample racks into an automated analyzer',
    presetProjectType: 'web-saas',
    presetComplexity: 'growth',
    presetModules: ['auth-rbac', 'analytics-reporting', 'cicd-iac'],
  },
];

export const CLIENT_TESTIMONIALS: ClientTestimonial[] = [
  {
    id: 'test-kaveripay',
    quote:
      'Before Clintex stepped in, our finance team spent every evening manually chasing UPI settlement mismatches across multiple spreadsheets. They built a clean append-only ledger, migrated live traffic smoothly, and cut reconciliation time by 64% within three months.',
    author: 'Karthik Sundaram',
    role: 'VP of Engineering',
    organization: 'KaveriPay Technologies, Bengaluru',
    engagement: 'UPI Settlement Engine · 12 Weeks',
    measuredOutcome: '-64% reconciliation latency across ₹2,400 Cr annual volume',
    caseStudyId: 'kaveripay-clearing',
  },
  {
    id: 'test-deccan',
    quote:
      'Most agencies hand over slides or fragile prototypes. Clintex worked directly with our Hyderabad infrastructure leads, rebuilt our telemetry ingestion in Go and ClickHouse, and handed over clean deployment runbooks our team uses every single day.',
    author: 'Priya Subramanian',
    role: 'Chief Technology Officer',
    organization: 'Deccan Cloud Systems, Hyderabad',
    engagement: 'Edge Telemetry Fabric · 10 Weeks',
    measuredOutcome: '4.2x faster deployments and 1.1M events/sec sustained',
    caseStudyId: 'deccan-cloud',
  },
  {
    id: 'test-vastracraft',
    quote:
      'Our boutique buyers across India used to wait two days for wholesale pricing over phone calls. Within eight weeks, Clintex delivered a fast B2B handloom portal synced with Tally and UPI billing that more than doubled our self-serve orders.',
    author: 'Raghavendra Rao',
    role: 'Managing Director',
    organization: 'VastraCraft Looms, Chennai',
    engagement: 'B2B Textile Platform · 8 Weeks',
    measuredOutcome: '+118% wholesale order volume in two quarters',
    caseStudyId: 'vastracraft-commerce',
  },
  {
    id: 'test-arogyagrid',
    quote:
      'Diagnostic lab teams have zero patience for slow or complicated software. Clintex focused only on the workflows we genuinely needed—cutting sample turnaround in half across 140 South Indian branches at a very transparent cost.',
    author: 'Dr. Meenakshi Narayanan',
    role: 'Head of Clinical Operations',
    organization: 'ArogyaGrid Diagnostics, Chennai',
    engagement: 'Diagnostic Operations Suite · 11 Weeks',
    measuredOutcome: '-51% report turnaround across 140 lab branches',
    caseStudyId: 'arogyagrid-diagnostics',
  },
];

export const CONSUMER_PROJECT_PRESETS: ConsumerProjectPreset[] = [
  {
    id: 'starter-business-portal',
    label: 'Business Website & Client Portal',
    summary: 'Clean responsive website, inquiry forms, admin login, and cloud hosting.',
    projectType: 'web-saas',
    complexity: 'mvp',
    defaultModules: ['auth-rbac', 'cicd-iac'],
    sampleBrief:
      'We need a clean business web application with customer inquiry management, admin dashboard login, and reliable cloud deployment.',
  },
  {
    id: 'online-store-upi',
    label: 'Online Store / E-Commerce (UPI)',
    summary: 'Product catalog, shopping cart, Razorpay/UPI checkout, and GST invoices.',
    projectType: 'commerce-marketplace',
    complexity: 'mvp',
    defaultModules: ['auth-rbac', 'billing-subscriptions'],
    sampleBrief:
      'We need an online store with product catalog, stock tracking, UPI/Razorpay checkout, order status updates, and GST billing.',
  },
  {
    id: 'billing-inventory-crm',
    label: 'Billing, Inventory & Staff CRM',
    summary: 'Internal dashboard for stock, invoices, role-based staff access, and reports.',
    projectType: 'web-saas',
    complexity: 'growth',
    defaultModules: ['auth-rbac', 'analytics-reporting', 'erp-integrations'],
    sampleBrief:
      'We need an internal CRM and inventory system with staff role permissions, daily sales reports, Excel export, and WhatsApp/Tally notifications.',
  },
  {
    id: 'custom-saas-product',
    label: 'Custom SaaS / Real-Time Web App',
    summary: 'Full multi-tenant web product with live updates, subscriptions, and analytics.',
    projectType: 'web-saas',
    complexity: 'growth',
    defaultModules: ['auth-rbac', 'billing-subscriptions', 'realtime-sync', 'cicd-iac'],
    sampleBrief:
      'We are launching a multi-tenant SaaS product requiring customer login, subscription plans, live real-time updates, and automated cloud hosting.',
  },
  {
    id: 'api-modernization',
    label: 'API Backend / Legacy Upgrade',
    summary: 'Speed up existing software, modernize old code, or build scalable backend APIs.',
    projectType: 'legacy-modernization',
    complexity: 'mvp',
    defaultModules: ['cicd-iac', 'security-load-audit'],
    sampleBrief:
      'We want to modernize our existing web system into a faster, secure backend API with automated backups and zero downtime.',
  },
];
