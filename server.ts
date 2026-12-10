import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  calculateCustomQuote,
  COMPLEXITY_TIERS,
  DEFAULT_QUOTE_CONFIG,
  FEATURE_MODULES,
  generateInquiryReference,
  generateQuoteReference,
  isValidQuoteStatus,
  PROJECT_TYPES,
  SUPPORT_PLANS,
  TIMELINE_PACES,
  validateContactInquiry,
  validateProjectRequest,
  type ComplexityTierId,
  type ContactInquiryRecord,
  type FeatureModuleId,
  type ProjectTypeId,
  type QuoteConfig,
  type SavedQuoteRecord,
  type SupportPlanId,
  type TimelinePaceId,
} from './src/utils/quoteEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const QUOTES_FILE = path.join(DATA_DIR, 'quotes.json');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');

const VALID_PROJECT_TYPES = new Set<string>(PROJECT_TYPES.map((p) => p.id));
const VALID_COMPLEXITY_TIERS = new Set<string>(COMPLEXITY_TIERS.map((t) => t.id));
const VALID_FEATURE_MODULES = new Set<string>(FEATURE_MODULES.map((m) => m.id));
const VALID_TIMELINE_PACES = new Set<string>(TIMELINE_PACES.map((p) => p.id));
const VALID_SUPPORT_PLANS = new Set<string>(SUPPORT_PLANS.map((s) => s.id));

const STUDIO_PROFILE = {
  name: 'Clintex',
  tagline: 'Full-Stack Software Engineering Studio',
  founder: 'NITHESH K.B',
  founderRole: 'Founder & Principal Architect',
  email: 'hello@clintex.in',
  phone: '+91 98402 41890',
  location: 'Salem, Tamil Nadu, India',
  servicesCount: 6,
  portfolioCount: 4,
};

function readJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJsonArray<T>(filePath: string, records: T[]): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(records, null, 2), 'utf-8');
  fs.renameSync(tempPath, filePath);
}

function normalizeQuoteRecord(record: SavedQuoteRecord): SavedQuoteRecord {
  return {
    ...record,
    status: isValidQuoteStatus(record.status) ? record.status : 'new',
    updatedAt: record.updatedAt ?? record.createdAt,
  };
}

function sanitizeConfig(input: unknown): QuoteConfig {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_QUOTE_CONFIG, modules: [...DEFAULT_QUOTE_CONFIG.modules] };
  }
  const candidate = input as Partial<QuoteConfig>;
  const projectType: ProjectTypeId =
    typeof candidate.projectType === 'string' && VALID_PROJECT_TYPES.has(candidate.projectType)
      ? (candidate.projectType as ProjectTypeId)
      : DEFAULT_QUOTE_CONFIG.projectType;
  const complexity: ComplexityTierId =
    typeof candidate.complexity === 'string' && VALID_COMPLEXITY_TIERS.has(candidate.complexity)
      ? (candidate.complexity as ComplexityTierId)
      : DEFAULT_QUOTE_CONFIG.complexity;
  const modules: FeatureModuleId[] = Array.isArray(candidate.modules)
    ? Array.from(
        new Set(
          candidate.modules.filter(
            (id): id is FeatureModuleId =>
              typeof id === 'string' && VALID_FEATURE_MODULES.has(id),
          ),
        ),
      )
    : [];
  const timeline: TimelinePaceId =
    typeof candidate.timeline === 'string' && VALID_TIMELINE_PACES.has(candidate.timeline)
      ? (candidate.timeline as TimelinePaceId)
      : DEFAULT_QUOTE_CONFIG.timeline;
  const support: SupportPlanId =
    typeof candidate.support === 'string' && VALID_SUPPORT_PLANS.has(candidate.support)
      ? (candidate.support as SupportPlanId)
      : DEFAULT_QUOTE_CONFIG.support;

  return {
    projectType,
    complexity,
    modules,
    timeline,
    support,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Cleanly reject malformed JSON request bodies without leaking internals
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON payload.' });
      return;
    }
    next(err);
  });

  app.get('/favicon.ico', (_req, res) => {
    res.status(204).end();
  });

  app.get('/api/health', (_req, res) => {
    const quotesCount = readJsonArray<SavedQuoteRecord>(QUOTES_FILE).length;
    const inquiriesCount = readJsonArray<ContactInquiryRecord>(INQUIRIES_FILE).length;
    res.json({
      ok: true,
      service: 'clintex-backend',
      timestamp: new Date().toISOString(),
      stats: { quotesCount, inquiriesCount },
    });
  });

  app.get('/api/studio', (_req, res) => {
    res.json({ studio: STUDIO_PROFILE });
  });

  // List quotes with optional ?status= and ?search= filters
  app.get('/api/quotes', (req, res) => {
    let quotes = readJsonArray<SavedQuoteRecord>(QUOTES_FILE).map(normalizeQuoteRecord);

    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    if (statusFilter && isValidQuoteStatus(statusFilter)) {
      quotes = quotes.filter((q) => q.status === statusFilter);
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    if (search) {
      quotes = quotes.filter((q) => {
        const haystack = `${q.reference} ${q.fullName} ${q.email} ${q.company} ${q.requirements}`.toLowerCase();
        return haystack.includes(search);
      });
    }

    res.json({ quotes });
  });

  // Fetch a single quote by ID or reference
  app.get('/api/quotes/:id', (req, res) => {
    const lookup = req.params.id.trim();
    const quotes = readJsonArray<SavedQuoteRecord>(QUOTES_FILE).map(normalizeQuoteRecord);
    const match = quotes.find(
      (item) => item.id === lookup || item.reference.toLowerCase() === lookup.toLowerCase(),
    );

    if (!match) {
      res.status(404).json({ error: 'Quote request not found.' });
      return;
    }

    res.json({ quote: match });
  });

  // Create and persist a new server-calculated custom INR quote
  app.post('/api/quotes', (req, res) => {
    const body = req.body ?? {};
    const config = sanitizeConfig(body.config);
    const fullName = typeof body.fullName === 'string' ? body.fullName : '';
    const email = typeof body.email === 'string' ? body.email : '';
    const phone = typeof body.phone === 'string' ? body.phone : '';
    const company = typeof body.company === 'string' ? body.company : '';
    const budgetTarget = typeof body.budgetTarget === 'string' ? body.budgetTarget : '';
    const requirements = typeof body.requirements === 'string' ? body.requirements : '';

    const validation = validateProjectRequest({
      fullName,
      email,
      phone,
      company,
      budgetTarget,
      requirements,
      config,
    });

    if (!validation.valid) {
      res.status(400).json({ error: 'Validation failed', errors: validation.errors });
      return;
    }

    const now = Date.now();
    const isoNow = new Date(now).toISOString();
    const record: SavedQuoteRecord = {
      id: `quote-${now}-${Math.floor(Math.random() * 1000)}`,
      reference: generateQuoteReference(now),
      createdAt: isoNow,
      updatedAt: isoNow,
      status: 'new',
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      company: company.trim(),
      budgetTarget: budgetTarget.trim(),
      requirements: requirements.trim(),
      config,
      estimate: calculateCustomQuote(config),
      persistedOnServer: true,
    };

    try {
      const existing = readJsonArray<SavedQuoteRecord>(QUOTES_FILE);
      const updated = [record, ...existing].slice(0, 100);
      writeJsonArray(QUOTES_FILE, updated);
      res.status(201).json({ quote: record });
    } catch {
      res.status(500).json({ error: 'Failed to save quote request.' });
    }
  });

  // Update a quote's workflow status
  app.patch('/api/quotes/:id', (req, res) => {
    const id = req.params.id;
    const status = req.body?.status;

    if (!isValidQuoteStatus(status)) {
      res.status(400).json({
        error: 'Invalid quote status. Allowed values: new, in_review, proposal_sent, approved.',
      });
      return;
    }

    try {
      const existing = readJsonArray<SavedQuoteRecord>(QUOTES_FILE).map(normalizeQuoteRecord);
      const index = existing.findIndex((item) => item.id === id);

      if (index === -1) {
        res.status(404).json({ error: 'Quote request not found.' });
        return;
      }

      const updatedRecord: SavedQuoteRecord = {
        ...existing[index],
        status,
        updatedAt: new Date().toISOString(),
      };
      existing[index] = updatedRecord;
      writeJsonArray(QUOTES_FILE, existing);
      res.json({ quote: updatedRecord });
    } catch {
      res.status(500).json({ error: 'Failed to update quote status.' });
    }
  });

  // Delete a saved quote by ID
  app.delete('/api/quotes/:id', (req, res) => {
    const id = req.params.id;
    try {
      const existing = readJsonArray<SavedQuoteRecord>(QUOTES_FILE);
      const next = existing.filter((item) => item.id !== id);
      if (next.length === existing.length) {
        res.status(404).json({ error: 'Quote request not found.' });
        return;
      }
      writeJsonArray(QUOTES_FILE, next);
      res.json({ ok: true, id });
    } catch {
      res.status(500).json({ error: 'Failed to remove quote request.' });
    }
  });

  // List saved direct contact inquiries
  app.get('/api/contact', (_req, res) => {
    const inquiries = readJsonArray<ContactInquiryRecord>(INQUIRIES_FILE);
    res.json({ inquiries });
  });

  // Save a direct contact inquiry from About Us
  app.post('/api/contact', (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name : '';
    const email = typeof body.email === 'string' ? body.email : '';
    const phone = typeof body.phone === 'string' ? body.phone : '';
    const message = typeof body.message === 'string' ? body.message : '';

    const validation = validateContactInquiry({ name, email, phone, message });
    if (!validation.valid) {
      res.status(400).json({ error: 'Validation failed', errors: validation.errors });
      return;
    }

    const now = Date.now();
    const inquiry: ContactInquiryRecord = {
      id: `inq-${now}-${Math.floor(Math.random() * 1000)}`,
      reference: generateInquiryReference(now),
      createdAt: new Date(now).toISOString(),
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      message: message.trim(),
    };

    try {
      const existing = readJsonArray<ContactInquiryRecord>(INQUIRIES_FILE);
      const updated = [inquiry, ...existing].slice(0, 100);
      writeJsonArray(INQUIRIES_FILE, updated);
      res.status(201).json({ inquiry });
    } catch {
      res.status(500).json({ error: 'Failed to save direct inquiry.' });
    }
  });

  // Delete a direct contact inquiry by ID
  app.delete('/api/contact/:id', (req, res) => {
    const id = req.params.id;
    try {
      const existing = readJsonArray<ContactInquiryRecord>(INQUIRIES_FILE);
      const next = existing.filter((item) => item.id !== id);
      if (next.length === existing.length) {
        res.status(404).json({ error: 'Inquiry not found.' });
        return;
      }
      writeJsonArray(INQUIRIES_FILE, next);
      res.json({ ok: true, id });
    } catch {
      res.status(500).json({ error: 'Failed to remove inquiry.' });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Clintex server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
