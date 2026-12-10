import { STUDIO_ABOUT } from '../data/studioData';

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#090B0E] py-12">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div>
            <a
              href="#top"
              className="font-display text-base font-semibold tracking-tight text-[#F4F5F7]"
            >
              Clintex
            </a>
            <p className="mt-1.5 text-xs text-[#8893A4]">
              <span>{STUDIO_ABOUT.location}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <a
                href={`mailto:${STUDIO_ABOUT.companyEmail}`}
                className="hover:text-[#E5A03D] transition-colors"
              >
                {STUDIO_ABOUT.companyEmail}
              </a>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <a
                href={STUDIO_ABOUT.companyPhoneHref}
                className="font-mono tabular-nums hover:text-[#E5A03D] transition-colors"
              >
                {STUDIO_ABOUT.companyPhone}
              </a>
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#9AA4B4]"
          >
            <a href="#services" className="hover:text-[#F4F5F7] transition-colors">
              Services
            </a>
            <a href="#portfolio" className="hover:text-[#F4F5F7] transition-colors">
              Portfolio
            </a>
            <a href="#testimonials" className="hover:text-[#F4F5F7] transition-colors">
              Testimonials
            </a>
            <a href="#quote" className="hover:text-[#F4F5F7] transition-colors">
              Request Quote
            </a>
            <a href="#about" className="hover:text-[#F4F5F7] transition-colors">
              About Us
            </a>
          </nav>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-6 text-xs text-[#727C8E]">
          <p>
            © {new Date().getFullYear()} Clintex · Founded by{' '}
            {STUDIO_ABOUT.founderName}.
          </p>
          <p>ISO 27001 aligned full-stack engineering</p>
        </div>
      </div>
    </footer>
  );
}
