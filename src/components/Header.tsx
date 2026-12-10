import { useState } from 'react';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'Services', href: '#services' },
  { label: 'Portfolio', href: '#portfolio' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Quote', href: '#quote' },
  { label: 'About', href: '#about' },
];

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#090B0E]">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-semibold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A03D]"
        >
          Clintex
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A4AEBC]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F4F5F7] hover:underline hover:underline-offset-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A03D]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action (+ mobile menu trigger on narrow viewports) */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#quote"
            className="hidden sm:inline-flex items-center justify-center rounded-md bg-[#E5A03D] px-4 py-2 text-xs font-semibold text-[#090B0E] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#EEB156] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
          >
            Request Quote
          </a>
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-[#12161E] text-[#F4F5F7] md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-b border-white/10 bg-[#0D1016] px-5 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-[#D2D8E1] hover:bg-white/5 hover:text-[#F4F5F7]"
              >
                {link.label}
              </a>
            ))}
            <a
              href="#quote"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-md bg-[#E5A03D] px-4 py-2.5 text-sm font-semibold text-[#090B0E]"
            >
              Request Quote
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
