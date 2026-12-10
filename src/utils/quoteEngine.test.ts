import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCustomQuote,
  DEFAULT_QUOTE_CONFIG,
  formatCurrency,
  formatQuoteAsPrintableHtml,
  formatQuoteAsText,
  generateInquiryReference,
  generateQuoteReference,
  isValidQuoteStatus,
  validateContactInquiry,
  validateProjectRequest,
  type QuoteConfig,
} from './quoteEngine';

test('calculateCustomQuote computes standard low-margin baseline and itemized totals in INR', () => {
  const estimate = calculateCustomQuote(DEFAULT_QUOTE_CONFIG);

  // web-saas (35000) * growth (1.25) = 43750 -> rounded to nearest 1000 = 44000
  // modules: auth-rbac (5000) + cicd-iac (4500) = 9500
  // pace: standard (0)
  // support: stabilization (6500)
  // subtotal = 44000 + 9500 + 6500 = 60000
  assert.equal(estimate.subtotal, 60000);
  assert.equal(estimate.minEstimate, 57000);
  assert.equal(estimate.maxEstimate, 63000);
  assert.ok(estimate.maxEstimate - estimate.minEstimate <= 10000);
  assert.ok(estimate.estimatedWeeksMin >= 3);
  assert.ok(estimate.estimatedWeeksMax > estimate.estimatedWeeksMin);

  const lineSum = estimate.lineItems.reduce((sum, item) => sum + item.amount, 0);
  assert.equal(lineSum, estimate.subtotal);

  const milestonePercentSum = estimate.milestones.reduce(
    (sum, item) => sum + item.percentage,
    0,
  );
  assert.equal(milestonePercentSum, 100);

  const milestoneAmountSum = estimate.milestones.reduce(
    (sum, item) => sum + item.amount,
    0,
  );
  assert.equal(milestoneAmountSum, estimate.subtotal);
});

test('calculateCustomQuote applies accelerated and flexible pace adjustments accurately', () => {
  const standardConfig: QuoteConfig = {
    projectType: 'api-distributed',
    complexity: 'mvp',
    modules: ['realtime-sync'],
    timeline: 'standard',
    support: 'handover',
  };
  const acceleratedConfig: QuoteConfig = {
    ...standardConfig,
    timeline: 'accelerated',
  };
  const flexibleConfig: QuoteConfig = {
    ...standardConfig,
    timeline: 'flexible',
  };

  const standard = calculateCustomQuote(standardConfig);
  const accelerated = calculateCustomQuote(acceleratedConfig);
  const flexible = calculateCustomQuote(flexibleConfig);

  assert.equal(standard.subtotal, 39000);
  assert.ok(accelerated.subtotal > standard.subtotal);
  assert.ok(accelerated.estimatedWeeksMin <= standard.estimatedWeeksMin);
  assert.ok(flexible.subtotal < standard.subtotal);
  assert.ok(flexible.estimatedWeeksMax >= standard.estimatedWeeksMax);
});

test('calculateCustomQuote deduplicates repeated module IDs', () => {
  const duplicated = calculateCustomQuote({
    ...DEFAULT_QUOTE_CONFIG,
    modules: ['auth-rbac', 'auth-rbac', 'billing-subscriptions'],
  });
  const clean = calculateCustomQuote({
    ...DEFAULT_QUOTE_CONFIG,
    modules: ['auth-rbac', 'billing-subscriptions'],
  });

  assert.equal(duplicated.subtotal, clean.subtotal);
  assert.equal(duplicated.lineItems.length, clean.lineItems.length);
});

test('validateProjectRequest rejects missing or malformed fields including phone and accepts valid requests', () => {
  const invalid = validateProjectRequest({
    fullName: 'A',
    email: 'not-an-email',
    phone: '1234',
    company: '',
    budgetTarget: '',
    requirements: 'Too short',
    config: DEFAULT_QUOTE_CONFIG,
  });

  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.requirements);

  const valid = validateProjectRequest({
    fullName: 'Karthik Sundaram',
    email: 'karthik@kaveripay.in',
    phone: '+91 98402 41890',
    company: 'KaveriPay Technologies',
    budgetTarget: '₹35,000 – ₹75,000',
    requirements:
      'Need a custom B2B portal with UPI billing, role permissions, and GST invoice exports.',
    config: DEFAULT_QUOTE_CONFIG,
  });

  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('generateQuoteReference, formatQuoteAsText and formatQuoteAsPrintableHtml produce well-formed INR briefs', () => {
  const ref = generateQuoteReference(1767225601234);
  assert.match(ref, /^CX-\d{4}-\d{4}$/);
  assert.equal(formatCurrency(60000), '₹60,000');
  assert.equal(formatCurrency(-4500), '-₹4,500');

  const estimate = calculateCustomQuote(DEFAULT_QUOTE_CONFIG);
  const record = {
    id: 'test-1',
    reference: ref,
    createdAt: new Date(1767225601234).toISOString(),
    fullName: 'Deepa Krishnan',
    email: 'deepa@vastracraft.in',
    phone: '+91 98402 41890',
    company: 'VastraCraft Looms',
    budgetTarget: '₹35,000 – ₹75,000',
    requirements: 'Build wholesale ordering portal with UPI payment checkout and stock sync.',
    config: DEFAULT_QUOTE_CONFIG,
    estimate,
  };

  const text = formatQuoteAsText(record);
  assert.ok(text.includes(ref));
  assert.ok(text.includes('CLINTEX'));
  assert.ok(text.includes('Deepa Krishnan'));
  assert.ok(text.includes(formatCurrency(estimate.minEstimate)));
  assert.ok(text.includes('₹'));

  const html = formatQuoteAsPrintableHtml(record);
  assert.ok(html.includes(ref));
  assert.ok(html.includes('Clintex'));
  assert.ok(html.includes('₹57,000'));
});

test('validateContactInquiry, generateInquiryReference and isValidQuoteStatus enforce backend input rules', () => {
  const bad = validateContactInquiry({
    name: 'A',
    email: 'invalid',
    phone: '12',
    message: 'short',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.phone);
  assert.ok(bad.errors.message);

  const ok = validateContactInquiry({
    name: 'Arvind Kumar',
    email: 'arvind@salemtextiles.in',
    phone: '+91 98402 41890',
    message: 'Looking to build an inventory and billing dashboard for our Salem office.',
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, {});

  assert.match(generateInquiryReference(1767225601234), /^INQ-\d{4}-\d{4}$/);
  assert.equal(isValidQuoteStatus('new'), true);
  assert.equal(isValidQuoteStatus('proposal_sent'), true);
  assert.equal(isValidQuoteStatus('invalid_status'), false);
});
