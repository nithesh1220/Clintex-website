import { useState, type FormEvent } from 'react';
import { Check, Mail, MapPin, MessageSquare, Phone, Send, User } from 'lucide-react';
import { STUDIO_ABOUT } from '../data/studioData';
import {
  validateContactInquiry,
  type ContactInquiryErrors,
  type ContactInquiryRecord,
} from '../utils/quoteEngine';

export function AboutSection() {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactInquiryErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedInquiry, setSavedInquiry] = useState<ContactInquiryRecord | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateContactInquiry({ name, email, phone, message });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, message }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.inquiry) {
        setSavedInquiry(data.inquiry as ContactInquiryRecord);
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
      } else if (response.status === 400 && data?.errors) {
        setErrors(data.errors as ContactInquiryErrors);
      } else {
        setSubmitError(data?.error ?? 'Could not send your message right now. Please try again.');
      }
    } catch {
      setSubmitError('Unable to reach the server. You can email us directly at hello@clintex.in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="about"
      className="relative z-10 scroll-mt-16 border-t border-white/10 bg-[#090B0E]/95 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left 7 columns: 4 concise lines about the studio */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#E5A03D] mb-3">About Us</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F5F7]">
              Practical full-stack engineering built on clarity and fair pricing.
            </h2>

            <div className="mt-6 space-y-3.5 text-sm sm:text-[15px] leading-relaxed text-[#BCC4D0]">
              {STUDIO_ABOUT.lines.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          </div>

          {/* Right 5 columns: Founder, Company Email, Company Phone, Studio Location & Direct Message */}
          <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#10141B]/95 p-6 sm:p-7">
            <h3 className="font-display text-lg font-semibold text-[#F4F5F7]">
              Studio &amp; Founder Contact
            </h3>
            <p className="mt-1 text-xs text-[#8C96A6]">
              Reach out directly for project discussions, technical scope reviews, or support.
            </p>

            <dl className="mt-6 space-y-4 border-t border-white/10 pt-5 text-sm">
              <div className="flex items-start gap-3">
                <User
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A03D]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-[#8C96A6]">Founder</dt>
                  <dd className="mt-0.5 font-medium text-[#F4F5F7]">
                    {STUDIO_ABOUT.founderName}
                  </dd>
                  <dd className="text-xs text-[#9AA4B4]">{STUDIO_ABOUT.founderRole}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-white/8 pt-4">
                <Mail
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A03D]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-[#8C96A6]">Company Email</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`mailto:${STUDIO_ABOUT.companyEmail}`}
                      className="font-mono text-sm text-[#F4F5F7] hover:text-[#E5A03D] transition-colors underline-offset-4 hover:underline"
                    >
                      {STUDIO_ABOUT.companyEmail}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-white/8 pt-4">
                <Phone
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A03D]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-[#8C96A6]">Company Number</dt>
                  <dd className="mt-0.5">
                    <a
                      href={STUDIO_ABOUT.companyPhoneHref}
                      className="font-mono tabular-nums text-sm text-[#F4F5F7] hover:text-[#E5A03D] transition-colors underline-offset-4 hover:underline"
                    >
                      {STUDIO_ABOUT.companyPhone}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-white/8 pt-4">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A03D]"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-[#8C96A6]">Engineering Hubs</dt>
                  <dd className="mt-0.5 text-sm text-[#D2D8E1]">
                    {STUDIO_ABOUT.location}
                  </dd>
                </div>
              </div>
            </dl>

            {/* Direct Message Toggle & Form */}
            <div className="mt-6 border-t border-white/10 pt-5">
              {!formOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(true);
                    setSavedInquiry(null);
                  }}
                  className="inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-md border border-[#E5A03D]/50 bg-[#E5A03D]/10 px-4 py-2 text-xs font-semibold text-[#F4F5F7] transition-colors hover:bg-[#E5A03D]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-[#E5A03D]" aria-hidden="true" />
                  <span>Send Direct Message</span>
                </button>
              ) : savedInquiry ? (
                <div
                  data-testid="contact-confirmation"
                  className="rounded-lg border border-[#E5A03D]/45 bg-[#151A22] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A03D]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Message Received</span>
                    </p>
                    <span className="font-mono text-[11px] text-[#C8D0DC]">
                      {savedInquiry.reference}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#BCC4D0]">
                    Thanks, {savedInquiry.name}. Your inquiry has been logged with Clintex
                    and we will reply to{' '}
                    <span className="font-mono text-[#F4F5F7]">{savedInquiry.email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSavedInquiry(null)}
                    className="mt-3 text-xs font-medium text-[#E5A03D] underline underline-offset-4 hover:text-[#F3D5A3]"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[#F4F5F7]">
                      Direct Message to Clintex
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setFormOpen(false);
                        setErrors({});
                        setSubmitError(null);
                      }}
                      className="text-xs text-[#8C96A6] hover:text-[#F4F5F7]"
                    >
                      Close
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-[11px] font-medium text-[#C3CBD6] mb-1"
                    >
                      Your Name <span className="text-[#E5A03D]">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                      className="w-full min-h-10 rounded-md border border-white/15 bg-[#0C0F14] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#E5A03D] focus:outline-none"
                    />
                    {errors.name && (
                      <p role="alert" className="mt-1 text-[11px] text-[#F59E8B]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-[11px] font-medium text-[#C3CBD6] mb-1"
                      >
                        Email <span className="text-[#E5A03D]">*</span>
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        autoComplete="email"
                        aria-invalid={Boolean(errors.email)}
                        className="w-full min-h-10 rounded-md border border-white/15 bg-[#0C0F14] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#E5A03D] focus:outline-none"
                      />
                      {errors.email && (
                        <p role="alert" className="mt-1 text-[11px] text-[#F59E8B]">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-[11px] font-medium text-[#C3CBD6] mb-1"
                      >
                        Phone (optional)
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        autoComplete="tel"
                        aria-invalid={Boolean(errors.phone)}
                        className="w-full min-h-10 rounded-md border border-white/15 bg-[#0C0F14] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#E5A03D] focus:outline-none"
                      />
                      {errors.phone && (
                        <p role="alert" className="mt-1 text-[11px] text-[#F59E8B]">
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-[11px] font-medium text-[#C3CBD6] mb-1"
                    >
                      Message <span className="text-[#E5A03D]">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      rows={3}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) {
                          setErrors((prev) => ({ ...prev, message: undefined }));
                        }
                      }}
                      placeholder="Share a quick question or schedule a call with Clintex."
                      aria-invalid={Boolean(errors.message)}
                      className="w-full rounded-md border border-white/15 bg-[#0C0F14] px-3 py-2 text-xs leading-relaxed text-[#F4F5F7] placeholder:text-[#667082] focus:border-[#E5A03D] focus:outline-none"
                    />
                    {errors.message && (
                      <p role="alert" className="mt-1 text-[11px] text-[#F59E8B]">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {submitError && (
                    <p role="alert" className="text-[11px] text-[#F59E8B]">
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-md bg-[#E5A03D] px-4 py-2 text-xs font-semibold text-[#090B0E] transition-colors hover:bg-[#EEB156] disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{submitting ? 'Sending…' : 'Send Message'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
