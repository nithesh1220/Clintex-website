import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Mail,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { STUDIO_ABOUT } from '../data/studioData';
import {
  calculateCustomQuote,
  COMPLEXITY_TIERS,
  DEFAULT_QUOTE_CONFIG,
  FEATURE_MODULES,
  formatCurrency,
  formatQuoteAsPrintableHtml,
  formatQuoteAsText,
  generateQuoteReference,
  PROJECT_TYPES,
  QUOTE_STATUS_OPTIONS,
  SUPPORT_PLANS,
  TIMELINE_PACES,
  validateProjectRequest,
  type FeatureModuleId,
  type QuoteConfig,
  type QuoteStatus,
  type SavedQuoteRecord,
  type ValidationErrors,
} from '../utils/quoteEngine';

const STORAGE_KEY = 'clintex_saved_quotes_inr_v1';
const LEGACY_STORAGE_KEY = 'meridian_saved_quotes_inr_v3';

const BUDGET_OPTIONS = [
  'Under ₹35,000',
  '₹35,000 – ₹75,000',
  '₹75,000 – ₹1,50,000',
  '₹1,50,000+',
  'Flexible / Need Estimate First',
];

interface QuoteSectionProps {
  config: QuoteConfig;
  presetNotice: string | null;
  draftRequirements: string | null;
  onConfigChange: (next: QuoteConfig) => void;
  onResetPreset: () => void;
  onConsumeDraftRequirements: () => void;
}

function loadLocalQuotes(): SavedQuoteRecord[] {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalQuotes(records: SavedQuoteRecord[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function copyTextReliably(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function QuoteSection({
  config,
  presetNotice,
  draftRequirements,
  onConfigChange,
  onResetPreset,
  onConsumeDraftRequirements,
}: QuoteSectionProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [budgetTarget, setBudgetTarget] = useState(BUDGET_OPTIONS[1]);
  const [requirements, setRequirements] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<SavedQuoteRecord | null>(null);
  const [savedQuotes, setSavedQuotes] = useState<SavedQuoteRecord[]>(() =>
    typeof window !== 'undefined' ? loadLocalQuotes() : [],
  );
  const [activeTab, setActiveTab] = useState<'configure' | 'saved'>('configure');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const confirmationRef = useRef<HTMLDivElement | null>(null);

  const estimate = useMemo(() => calculateCustomQuote(config), [config]);

  // Apply consumer requirement draft when selected from Testimonials picker
  useEffect(() => {
    if (draftRequirements) {
      setRequirements(draftRequirements);
      setActiveTab('configure');
      if (errors.requirements) {
        setErrors((prev) => ({ ...prev, requirements: undefined }));
      }
      onConsumeDraftRequirements();
    }
  }, [draftRequirements, errors.requirements, onConsumeDraftRequirements]);

  // Hydrate saved quotes from the Express backend API on mount
  useEffect(() => {
    let active = true;
    fetch('/api/quotes')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !Array.isArray(data.quotes)) return;
        const serverList = data.quotes as SavedQuoteRecord[];
        setSavedQuotes((prev) => {
          const seen = new Set(serverList.map((q) => q.id));
          const merged = [
            ...serverList,
            ...prev.filter((localItem) => !seen.has(localItem.id)),
          ];
          saveLocalQuotes(merged);
          return merged;
        });
      })
      .catch(() => {
        // Offline or static preview fallback cleanly uses localStorage
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveLocalQuotes(savedQuotes);
  }, [savedQuotes]);

  const toggleModule = (moduleId: FeatureModuleId) => {
    const exists = config.modules.includes(moduleId);
    const nextModules = exists
      ? config.modules.filter((id) => id !== moduleId)
      : [...config.modules, moduleId];
    onConfigChange({ ...config, modules: nextModules });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const payload = {
      fullName,
      email,
      phone,
      company,
      budgetTarget,
      requirements,
      config: { ...config, modules: [...config.modules] },
    };

    const validation = validateProjectRequest(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    let savedRecord: SavedQuoteRecord | null = null;

    try {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const data = await response.json();
        if (data?.quote) {
          savedRecord = data.quote as SavedQuoteRecord;
        }
      } else if (response.status === 400) {
        const data = await response.json().catch(() => null);
        if (data?.errors) {
          setErrors(data.errors as ValidationErrors);
          setSubmitting(false);
          return;
        }
      }
    } catch {
      // Fall through to local deterministic record generation so user never loses their quote
    }

    if (!savedRecord) {
      const now = Date.now();
      const isoNow = new Date(now).toISOString();
      savedRecord = {
        id: `quote-${now}`,
        reference: generateQuoteReference(now),
        createdAt: isoNow,
        updatedAt: isoNow,
        status: 'new',
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        company: company.trim(),
        budgetTarget,
        requirements: requirements.trim(),
        config: { ...config, modules: [...config.modules] },
        estimate: calculateCustomQuote(config),
        persistedOnServer: false,
      };
    }

    setSubmitting(false);
    setSubmittedRecord(savedRecord);
    setSavedQuotes((prev) => [
      savedRecord,
      ...prev.filter((item) => item.id !== savedRecord.id),
    ]);

    window.setTimeout(() => {
      confirmationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleCopyBrief = async (record: SavedQuoteRecord) => {
    const text = formatQuoteAsText(record);
    const copied = await copyTextReliably(text);
    if (copied) {
      setCopiedId(record.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleDownloadBrief = (record: SavedQuoteRecord) => {
    const text = formatQuoteAsText(record);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${record.reference.toLowerCase()}-quote-brief.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadProposalHtml = (record: SavedQuoteRecord) => {
    const html = formatQuoteAsPrintableHtml(record);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${record.reference.toLowerCase()}-proposal.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleLoadSavedIntoEditor = (record: SavedQuoteRecord) => {
    onConfigChange({
      ...record.config,
      modules: [...record.config.modules],
    });
    setFullName(record.fullName);
    setEmail(record.email);
    setPhone(record.phone ?? '');
    setCompany(record.company);
    if (BUDGET_OPTIONS.includes(record.budgetTarget)) {
      setBudgetTarget(record.budgetTarget);
    }
    setRequirements(record.requirements);
    setActiveTab('configure');
  };

  const handleUpdateQuoteStatus = async (id: string, nextStatus: QuoteStatus) => {
    const updatedAt = new Date().toISOString();
    setSavedQuotes((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: nextStatus, updatedAt } : item,
      ),
    );
    if (submittedRecord?.id === id) {
      setSubmittedRecord((prev) =>
        prev ? { ...prev, status: nextStatus, updatedAt } : prev,
      );
    }
    try {
      await fetch(`/api/quotes/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch {
      // Optimistic local status update retained
    }
  };

  const handleDeleteSaved = async (id: string) => {
    setSavedQuotes((prev) => prev.filter((item) => item.id !== id));
    if (submittedRecord?.id === id) {
      setSubmittedRecord(null);
    }
    try {
      await fetch(`/api/quotes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // Local removal already applied
    }
  };

  const handleResetForm = () => {
    setSubmittedRecord(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setCompany('');
    setRequirements('');
    setErrors({});
    setSubmitError(null);
    onConfigChange(DEFAULT_QUOTE_CONFIG);
    onResetPreset();
  };

  const buildMailtoHref = (record: SavedQuoteRecord) => {
    const subject = encodeURIComponent(
      `Project Quote Brief ${record.reference} — ${record.company || record.fullName}`,
    );
    const body = encodeURIComponent(formatQuoteAsText(record));
    return `mailto:${STUDIO_ABOUT.companyEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <section
      id="quote"
      className="relative z-10 scroll-mt-16 border-t border-white/10 bg-[#090B0E]/94 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        {/* Header & View Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#E5A03D] mb-3">
              Interactive Project Request
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F5F7]">
              Scope your software and receive a custom engineering quote.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#A4AEBC]">
              Standard, transparent Indian engineering rates with tight margins. Configure
              your architecture and modules below to generate and save a live proposal.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Quote workspace views"
            className="inline-flex items-center gap-1 self-start rounded-lg border border-white/10 bg-[#10141B] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'configure'}
              onClick={() => setActiveTab('configure')}
              className={`min-h-9 rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'configure'
                  ? 'bg-[#222936] text-[#F4F5F7]'
                  : 'text-[#9AA4B4] hover:text-[#F4F5F7]'
              }`}
            >
              Configure Quote
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'saved'}
              onClick={() => setActiveTab('saved')}
              className={`min-h-9 rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'saved'
                  ? 'bg-[#222936] text-[#F4F5F7]'
                  : 'text-[#9AA4B4] hover:text-[#F4F5F7]'
              }`}
            >
              Saved Quotes ({savedQuotes.length})
            </button>
          </div>
        </div>

        {/* Preset notice when user pre-filled from Services, Case Studies, or Consumer Requirements */}
        {presetNotice && activeTab === 'configure' && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5A03D]/35 bg-[#E5A03D]/10 px-4 py-3 text-sm text-[#F3D5A3]">
            <p>{presetNotice}</p>
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F5F7] underline underline-offset-4 hover:text-[#E5A03D]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Scope</span>
            </button>
          </div>
        )}

        {activeTab === 'saved' ? (
          <div className="mt-10" data-testid="saved-quotes-panel">
            {savedQuotes.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#10141B] p-10 text-center">
                <h3 className="font-display text-xl font-semibold text-[#F4F5F7]">
                  No saved quote briefs yet
                </h3>
                <p className="mt-2 text-sm text-[#9AA4B4]">
                  Configure your project requirements and submit the request form to
                  generate a downloadable engineering proposal.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('configure')}
                  className="mt-5 inline-flex min-h-10 items-center justify-center rounded-md bg-[#E5A03D] px-5 py-2 text-xs font-semibold text-[#090B0E] hover:bg-[#EEB156]"
                >
                  Start New Quote
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {savedQuotes.map((record) => (
                  <article
                    key={record.id}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#10141B] p-6"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <p className="font-mono text-xs font-medium text-[#E5A03D]">
                            {record.reference}
                          </p>
                          <select
                            aria-label={`Status for ${record.reference}`}
                            value={record.status ?? 'new'}
                            onChange={(e) =>
                              handleUpdateQuoteStatus(record.id, e.target.value as QuoteStatus)
                            }
                            className="rounded border border-white/15 bg-[#0C0F14] px-2 py-0.5 text-[11px] font-medium text-[#D2D8E1] focus:border-[#E5A03D] focus:outline-none"
                          >
                            {QUOTE_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <p className="font-mono text-xs text-[#8C96A6]">
                          {new Date(record.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-semibold text-[#F4F5F7]">
                        {record.company
                          ? `${record.company} — ${record.fullName}`
                          : record.fullName}
                      </h3>

                      <p className="mt-2 font-mono tabular-nums text-xl font-medium text-[#F4F5F7]">
                        {formatCurrency(record.estimate.minEstimate)} –{' '}
                        {formatCurrency(record.estimate.maxEstimate)}
                        <span className="ml-2.5 text-xs font-normal text-[#9AA4B4]">
                          {record.estimate.estimatedWeeksMin}–
                          {record.estimate.estimatedWeeksMax} weeks
                        </span>
                      </p>

                      <p className="mt-3 text-sm leading-relaxed text-[#B2BAC7] line-clamp-3">
                        {record.requirements}
                      </p>

                      <p className="mt-3 text-xs text-[#8C96A6]">
                        {record.estimate.lineItems.map((i) => i.label).join(' · ')}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadProposalHtml(record)}
                          aria-label={`Download printable proposal ${record.reference}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/15 bg-[#161C26] px-3 py-1.5 text-xs font-medium text-[#F4F5F7] hover:bg-white/10"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Proposal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadBrief(record)}
                          aria-label={`Download text brief ${record.reference}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/12 px-3 py-1.5 text-xs font-medium text-[#C3CBD6] hover:text-[#F4F5F7]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>.txt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyBrief(record)}
                          aria-label={`Copy quote brief ${record.reference}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/12 px-3 py-1.5 text-xs font-medium text-[#C3CBD6] hover:text-[#F4F5F7]"
                        >
                          {copiedId === record.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#E5A03D]" aria-hidden="true" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadSavedIntoEditor(record)}
                          aria-label={`Load scope for ${record.reference}`}
                          className="inline-flex min-h-9 items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#E5A03D] hover:bg-[#E5A03D]/10"
                        >
                          <span>Edit Scope</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(record.id)}
                        aria-label={`Delete saved quote ${record.reference}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#9AA4B4] hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 7 columns: Interactive Requirements Configurator + Client Form */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="lg:col-span-7 space-y-8 rounded-xl border border-white/10 bg-[#10141B]/95 p-6 sm:p-8"
            >
              {/* Step 1: Project Type */}
              <fieldset>
                <legend className="font-display text-lg font-semibold text-[#F4F5F7]">
                  <span className="font-mono text-xs font-normal text-[#E5A03D] mr-2">
                    01.
                  </span>
                  Project Architecture
                </legend>
                <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PROJECT_TYPES.map((option) => {
                    const selected = config.projectType === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          onConfigChange({ ...config, projectType: option.id })
                        }
                        className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D] ${
                          selected
                            ? 'border-[#E5A03D] bg-[#E5A03D]/10 text-[#F4F5F7]'
                            : 'border-white/10 bg-[#141922] text-[#C8D0DC] hover:border-white/22'
                        }`}
                      >
                        <div className="flex w-full items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F4F5F7]">
                            {option.label}
                          </span>
                          <span className="font-mono tabular-nums text-xs text-[#E5A03D] shrink-0">
                            {formatCurrency(option.baseCost)}+
                          </span>
                        </div>
                        <span className="mt-1.5 text-xs leading-relaxed text-[#9AA4B4]">
                          {option.summary}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Step 2: Complexity Tier */}
              <fieldset className="border-t border-white/8 pt-7">
                <legend className="font-display text-lg font-semibold text-[#F4F5F7]">
                  <span className="font-mono text-xs font-normal text-[#E5A03D] mr-2">
                    02.
                  </span>
                  Scale &amp; Reliability Tier
                </legend>
                <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {COMPLEXITY_TIERS.map((tier) => {
                    const selected = config.complexity === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          onConfigChange({ ...config, complexity: tier.id })
                        }
                        className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D] ${
                          selected
                            ? 'border-[#E5A03D] bg-[#E5A03D]/10'
                            : 'border-white/10 bg-[#141922] hover:border-white/22'
                        }`}
                      >
                        <span className="text-sm font-semibold text-[#F4F5F7]">
                          {tier.label}
                        </span>
                        <span className="mt-1 text-xs leading-relaxed text-[#9AA4B4]">
                          {tier.summary}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Step 3: Feature Modules */}
              <fieldset className="border-t border-white/8 pt-7">
                <legend className="font-display text-lg font-semibold text-[#F4F5F7]">
                  <span className="font-mono text-xs font-normal text-[#E5A03D] mr-2">
                    03.
                  </span>
                  Functional Capabilities
                </legend>
                <p className="mt-1 text-xs text-[#9AA4B4]">
                  Select only the modules required for your initial release.
                </p>
                <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FEATURE_MODULES.map((mod) => {
                    const checked = config.modules.includes(mod.id);
                    return (
                      <label
                        key={mod.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors duration-150 ${
                          checked
                            ? 'border-[#E5A03D]/80 bg-[#E5A03D]/10'
                            : 'border-white/10 bg-[#141922] hover:border-white/22'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(mod.id)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-[#E5A03D]"
                        />
                        <span className="flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-medium text-[#F4F5F7]">
                              {mod.label}
                            </span>
                            <span className="font-mono tabular-nums text-xs text-[#E5A03D] shrink-0">
                              +{formatCurrency(mod.cost)}
                            </span>
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-[#95A0B0]">
                            {mod.summary}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Step 4: Timeline & Support */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-white/8 pt-7">
                <fieldset>
                  <legend className="font-display text-base font-semibold text-[#F4F5F7]">
                    <span className="font-mono text-xs font-normal text-[#E5A03D] mr-2">
                      04.
                    </span>
                    Delivery Pace
                  </legend>
                  <div className="mt-3 space-y-2">
                    {TIMELINE_PACES.map((pace) => {
                      const selected = config.timeline === pace.id;
                      return (
                        <button
                          key={pace.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            onConfigChange({ ...config, timeline: pace.id })
                          }
                          className={`flex w-full flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                            selected
                              ? 'border-[#E5A03D] bg-[#E5A03D]/10'
                              : 'border-white/10 bg-[#141922] hover:border-white/22'
                          }`}
                        >
                          <span className="text-sm font-medium text-[#F4F5F7]">
                            {pace.label}
                          </span>
                          <span className="mt-0.5 text-xs text-[#9AA4B4]">
                            {pace.summary}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="font-display text-base font-semibold text-[#F4F5F7]">
                    <span className="font-mono text-xs font-normal text-[#E5A03D] mr-2">
                      05.
                    </span>
                    Post-Launch Support
                  </legend>
                  <div className="mt-3 space-y-2">
                    {SUPPORT_PLANS.map((plan) => {
                      const selected = config.support === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            onConfigChange({ ...config, support: plan.id })
                          }
                          className={`flex w-full flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                            selected
                              ? 'border-[#E5A03D] bg-[#E5A03D]/10'
                              : 'border-white/10 bg-[#141922] hover:border-white/22'
                          }`}
                        >
                          <span className="flex w-full items-baseline justify-between gap-2">
                            <span className="text-sm font-medium text-[#F4F5F7]">
                              {plan.label}
                            </span>
                            <span className="font-mono tabular-nums text-xs text-[#E5A03D]">
                              {plan.cost === 0 ? 'Included' : `+${formatCurrency(plan.cost)}`}
                            </span>
                          </span>
                          <span className="mt-0.5 text-xs text-[#9AA4B4]">
                            {plan.summary}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* Step 6: Client Details & Software Requirements */}
              <div className="border-t border-white/8 pt-7 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#F4F5F7]">
                  <span className="font-mono text-xs font-normal text-[#E5A03D] mr-2">
                    06.
                  </span>
                  Project Brief &amp; Contact Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="quote-full-name"
                      className="block text-xs font-medium text-[#C3CBD6] mb-1.5"
                    >
                      Full Name <span className="text-[#E5A03D]">*</span>
                    </label>
                    <input
                      id="quote-full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) {
                          setErrors((prev) => ({ ...prev, fullName: undefined }));
                        }
                      }}
                      autoComplete="name"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? 'error-full-name' : undefined}
                      className="w-full min-h-11 rounded-md border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#667082] focus:border-[#E5A03D] focus:outline-none"
                    />
                    {errors.fullName && (
                      <p
                        id="error-full-name"
                        role="alert"
                        className="mt-1.5 text-xs text-[#F59E8B]"
                      >
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="quote-email"
                      className="block text-xs font-medium text-[#C3CBD6] mb-1.5"
                    >
                      Work Email <span className="text-[#E5A03D]">*</span>
                    </label>
                    <input
                      id="quote-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) {
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'error-email' : undefined}
                      className="w-full min-h-11 rounded-md border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#667082] focus:border-[#E5A03D] focus:outline-none"
                    />
                    {errors.email && (
                      <p
                        id="error-email"
                        role="alert"
                        className="mt-1.5 text-xs text-[#F59E8B]"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="quote-phone"
                      className="block text-xs font-medium text-[#C3CBD6] mb-1.5"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="quote-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) {
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }
                      }}
                      placeholder="+91 98402 41890"
                      autoComplete="tel"
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'error-phone' : undefined}
                      className="w-full min-h-11 rounded-md border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#667082] focus:border-[#E5A03D] focus:outline-none"
                    />
                    {errors.phone && (
                      <p
                        id="error-phone"
                        role="alert"
                        className="mt-1.5 text-xs text-[#F59E8B]"
                      >
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="quote-company"
                      className="block text-xs font-medium text-[#C3CBD6] mb-1.5"
                    >
                      Organization
                    </label>
                    <input
                      id="quote-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="KaveriPay Technologies"
                      autoComplete="organization"
                      className="w-full min-h-11 rounded-md border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#667082] focus:border-[#E5A03D] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="quote-budget"
                      className="block text-xs font-medium text-[#C3CBD6] mb-1.5"
                    >
                      Target Budget Range
                    </label>
                    <select
                      id="quote-budget"
                      value={budgetTarget}
                      onChange={(e) => setBudgetTarget(e.target.value)}
                      className="w-full min-h-11 rounded-md border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm text-[#F4F5F7] focus:border-[#E5A03D] focus:outline-none"
                    >
                      {BUDGET_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quote-requirements"
                    className="block text-xs font-medium text-[#C3CBD6] mb-1.5"
                  >
                    Software Requirements &amp; Technical Context{' '}
                    <span className="text-[#E5A03D]">*</span>
                  </label>
                  <textarea
                    id="quote-requirements"
                    rows={4}
                    value={requirements}
                    onChange={(e) => {
                      setRequirements(e.target.value);
                      if (errors.requirements) {
                        setErrors((prev) => ({ ...prev, requirements: undefined }));
                      }
                    }}
                    placeholder="Outline your core workflows, UPI/billing needs, user roles, and desired launch timeline."
                    aria-invalid={Boolean(errors.requirements)}
                    aria-describedby={
                      errors.requirements ? 'error-requirements' : undefined
                    }
                    className="w-full rounded-md border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm leading-relaxed text-[#F4F5F7] placeholder:text-[#667082] focus:border-[#E5A03D] focus:outline-none"
                  />
                  {errors.requirements && (
                    <p
                      id="error-requirements"
                      role="alert"
                      className="mt-1.5 text-xs text-[#F59E8B]"
                    >
                      {errors.requirements}
                    </p>
                  )}
                </div>

                {submitError && (
                  <p role="alert" className="text-xs text-[#F59E8B]">
                    {submitError}
                  </p>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-[#8C96A6]">
                    Saves your quote brief immediately and prepares a downloadable proposal.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#E5A03D] px-6 py-3 text-sm font-semibold text-[#090B0E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EEB156] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
                  >
                    {submitting ? 'Generating Quote…' : 'Submit Project Request'}
                  </button>
                </div>
              </div>
            </form>

            {/* Right 5 columns: Sticky Live Custom Quote Summary & Confirmation */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              {submittedRecord && (
                <div
                  ref={confirmationRef}
                  data-testid="quote-confirmation"
                  className="scroll-mt-24 rounded-xl border border-[#E5A03D]/55 bg-[#161A20] p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold text-[#E5A03D]">
                      Custom Quote Brief Saved
                    </p>
                    <span className="font-mono text-xs text-[#D2D8E1]">
                      {submittedRecord.reference}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F5F7]">
                    Thank you, {submittedRecord.fullName}.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#B8C1CE]">
                    Your request has been logged under reference{' '}
                    <span className="font-mono text-[#F4F5F7]">
                      {submittedRecord.reference}
                    </span>
                    . Download your itemized proposal below or send it directly to our
                    engineering desk.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadProposalHtml(submittedRecord)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-[#E5A03D] px-4 py-2 text-xs font-semibold text-[#090B0E] hover:bg-[#EEB156]"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download Proposal (.html)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadBrief(submittedRecord)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-white/15 bg-[#10141B] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:bg-white/5"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Brief (.txt)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyBrief(submittedRecord)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-white/15 bg-[#10141B] px-3.5 py-2 text-xs font-medium text-[#F4F5F7] hover:bg-white/5"
                    >
                      {copiedId === submittedRecord.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#E5A03D]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <a
                      href={buildMailtoHref(submittedRecord)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-white/15 bg-[#10141B] px-3.5 py-2 text-xs font-medium text-[#E5A03D] hover:bg-white/5"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Email Studio</span>
                    </a>
                  </div>
                </div>
              )}

              <div
                data-testid="live-quote-summary"
                className="rounded-xl border border-white/12 bg-[#10141B]/95 p-6 sm:p-7"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-lg font-semibold text-[#F4F5F7]">
                    Live Custom Quote
                  </h3>
                  <span className="font-mono tabular-nums text-xs text-[#9AA4B4]">
                    Standard INR Rate
                  </span>
                </div>

                {/* Primary Investment Band */}
                <div className="mt-4 border-b border-white/10 pb-5">
                  <p
                    data-testid="quote-price-range"
                    className="font-mono tabular-nums text-xl sm:text-[1.45rem] font-medium tracking-tight text-[#F4F5F7]"
                  >
                    {formatCurrency(estimate.minEstimate)} –{' '}
                    {formatCurrency(estimate.maxEstimate)}
                  </p>
                  <p
                    data-testid="quote-timeline"
                    className="mt-2 text-xs text-[#A4AEBC]"
                  >
                    Estimated delivery:{' '}
                    <span className="font-mono tabular-nums text-[#E5A03D] font-medium">
                      {estimate.estimatedWeeksMin}–{estimate.estimatedWeeksMax} weeks
                    </span>
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#8C96A6]">
                    Squad: {estimate.squad}
                  </p>
                </div>

                {/* Itemized Breakdown */}
                <div className="mt-5">
                  <h4 className="text-xs font-semibold text-[#C3CBD6]">
                    Itemized Scope Breakdown
                  </h4>
                  <ul className="mt-3 space-y-2.5 text-xs">
                    {estimate.lineItems.map((item) => (
                      <li
                        key={item.label}
                        className="flex items-baseline justify-between gap-4"
                      >
                        <span className="text-[#A4AEBC]">{item.label}</span>
                        <span className="font-mono tabular-nums text-[#F4F5F7] shrink-0">
                          {formatCurrency(item.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-baseline justify-between border-t border-white/10 pt-3 text-sm font-semibold">
                    <span className="text-[#F4F5F7]">Standard Baseline</span>
                    <span
                      data-testid="quote-subtotal"
                      className="font-mono tabular-nums text-[#E5A03D]"
                    >
                      {formatCurrency(estimate.subtotal)}
                    </span>
                  </div>
                </div>

                {/* Milestone Schedule */}
                <div className="mt-6 border-t border-white/10 pt-5">
                  <h4 className="text-xs font-semibold text-[#C3CBD6]">
                    Suggested Milestone Schedule
                  </h4>
                  <ul className="mt-3 space-y-2.5 text-xs">
                    {estimate.milestones.map((m) => (
                      <li
                        key={m.phase}
                        className="flex items-baseline justify-between gap-3"
                      >
                        <div>
                          <p className="text-[#D2D8E1]">{m.phase}</p>
                          <p className="font-mono text-[11px] text-[#7D8798]">
                            {m.weekWindow} · {m.percentage}%
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-[#B8C1CE] shrink-0">
                          {formatCurrency(m.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
