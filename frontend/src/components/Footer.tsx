import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo.js';
import { DemoBadge } from './ui.js';

/**
 * Balanced 4-column institutional footer aligned with the 1440px layout.
 * Desktop: 4 horizontal columns; Tablet: 2 balanced columns; Mobile: stacked with bottom-nav clearance.
 */
export default function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  const columns: { heading: string; links: { to: string; label: string }[] }[] = [
    {
      heading: t('footer.marketplace'),
      links: [
        { to: '/market', label: t('nav.market') },
        { to: '/auctions', label: t('nav.auctions') },
        { to: '/shop', label: t('nav.shop') },
        { to: '/insights', label: t('nav.insights') },
      ],
    },
    {
      heading: t('footer.company'),
      links: [
        { to: '/about', label: t('nav.about') },
        { to: '/learn', label: t('nav.learn') },
        { to: '/schemes', label: t('nav.schemes') },
        { to: '/contact', label: t('nav.contact') },
      ],
    },
    {
      heading: t('footer.resources'),
      links: [
        { to: '/blog', label: t('nav.blog') },
        { to: '/about#sdg', label: t('footer.sdgLink') },
        { to: '/categories', label: t('nav.categories') },
        { to: '/login', label: t('auth.login') },
      ],
    },
  ];

  return (
    <footer className="mt-12 border-t border-line bg-surface-soft text-ink">
      <div className="app-container py-8 pb-24 lg:py-10 lg:pb-10">
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <span className="inline-flex sm:hidden">
              <BrandLogo variant="compact" to="/" className="h-9 w-auto" />
            </span>
            <span className="hidden sm:inline-flex">
              <BrandLogo variant="horizontal" to="/" className="h-14 w-auto" />
            </span>
            <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
              {t('footer.blurb')}
            </p>
            <div>
              <DemoBadge />
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.heading}>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-brand-800">
                {column.heading}
              </h2>
              <ul className="mt-2.5 space-y-2">
                {column.links.map((link) => (
                  <li key={link.to + link.label}>
                    <Link
                      to={link.to}
                      className="inline-block py-0.5 text-[15px] text-ink transition hover:text-brand-800 hover:underline sm:text-sm sm:text-ink-muted"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-1.5 border-t border-line pt-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer.rights', { year })}</p>
          <p>{t('footer.madeIn')}</p>
        </div>
      </div>
    </footer>
  );
}
