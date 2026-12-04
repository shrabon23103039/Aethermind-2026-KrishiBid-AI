import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.js';
import { Icon, type IconName } from '../components/icons.js';
import { DemoBadge } from '../components/ui.js';

const CAPABILITY_LIST: { key: string; icon: IconName; to: string }[] = [
  { key: 'marketplace', icon: 'market', to: '/market' },
  { key: 'listings', icon: 'wheat', to: '/shop' },
  { key: 'auctions', icon: 'gavel', to: '/auctions' },
  { key: 'fixed', icon: 'basket', to: '/shop' },
  { key: 'orders', icon: 'orders', to: '/login' },
  { key: 'diagnose', icon: 'diagnose', to: '/login' },
  { key: 'advisor', icon: 'advisor', to: '/login' },
  { key: 'insights', icon: 'insights', to: '/insights' },
];

export default function LandingPage() {
  const { t } = useTranslation();
  const problemItems = t('about.problemItems', { returnObjects: true }) as string[];

  return (
    <div className="space-y-12 pb-6 sm:space-y-14">
      {/* -------------------------------------------------------------- 1. Hero */}
      <section className="grid items-center gap-6 border-b border-line pb-8 pt-1 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              {t('about.kicker')}
            </span>
            <DemoBadge />
          </div>

          <h1 className="text-[1.75rem] font-bold leading-[1.22] tracking-tight text-ink sm:text-4xl lg:text-[2.5rem]">
            {t('about.heroTitle')}
          </h1>

          <p className="max-w-2xl text-[15px] leading-[1.6] text-ink-muted sm:text-base">
            {t('about.heroBody')}
          </p>

          <div className="flex flex-col gap-2.5 pt-1 xs:flex-row xs:flex-wrap">
            <Link to="/market" className="btn-primary">
              <Icon name="market" className="h-4 w-4" />
              {t('guest.heroPrimaryCta')}
            </Link>
            <Link to="/signup" className="btn-secondary">
              {t('guest.heroSecondaryCta')}
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-line bg-surface-soft lg:col-span-5">
          <img
            src="/assets/agriculture/banners/hero-farmer.webp"
            alt={t('about.heroTitle')}
            fetchPriority="high"
            decoding="async"
            className="aspect-[16/10] w-full object-cover sm:aspect-[4/3]"
          />
        </div>
      </section>

      {/* ---------------------------------------------- 2. Problem & 3. Solution */}
      <section className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="border-t-2 border-harvest-500 pt-4">
          <h2 className="text-[1.375rem] font-bold leading-[1.3] text-ink sm:text-2xl">
            {t('about.problemTitle')}
          </h2>
          <p className="mt-2 text-[15px] leading-[1.6] text-ink-muted sm:text-base">
            {t('about.problemIntro')}
          </p>
          <ul className="mt-4 space-y-2.5 text-[15px] leading-[1.6] text-ink">
            {Array.isArray(problemItems) &&
              problemItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-harvest-500" />
                  <span>{item}</span>
                </li>
              ))}
          </ul>
        </div>

        <div className="border-t-2 border-brand-800 pt-4">
          <h2 className="text-[1.375rem] font-bold leading-[1.3] text-ink sm:text-2xl">
            {t('about.solutionTitle')}
          </h2>
          <p className="mt-2 text-[15px] leading-[1.6] text-ink sm:text-base">
            {t('about.solutionBody')}
          </p>
          <div className="mt-5 flex flex-col gap-2 border-t border-line pt-4">
            <BrandLogo variant="compact" className="h-9 w-auto self-start sm:hidden" />
            <BrandLogo variant="horizontal" className="hidden h-12 w-auto self-start sm:block" />
            <p className="text-sm leading-[1.55] text-ink-muted">{t('footer.blurb')}</p>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------- 4. Platform Capabilities */}
      <section className="border-t border-line pt-10">
        <div className="mb-6 max-w-2xl">
          <h2 className="text-[1.375rem] font-bold leading-[1.3] text-ink sm:text-2xl">
            {t('about.capabilitiesTitle')}
          </h2>
          <p className="mt-1.5 text-[15px] leading-[1.55] text-ink-muted sm:text-base">
            {t('about.capabilitiesSubtitle')}
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {CAPABILITY_LIST.map((cap) => (
            <Link
              key={cap.key}
              to={cap.to}
              className="group flex h-full flex-col rounded-lg border border-line bg-white p-4 transition hover:border-brand-600 hover:bg-surface-soft/50 sm:p-5"
            >
              <Icon name={cap.icon} className="h-5 w-5 text-brand-800" />
              <h3 className="mt-3 text-base font-bold leading-snug text-ink group-hover:text-brand-800">
                {t(`about.capabilities.${cap.key}.title`)}
              </h3>
              <p className="mt-1.5 text-[14px] leading-[1.55] text-ink-muted sm:text-[15px]">
                {t(`about.capabilities.${cap.key}.body`)}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------- 5. Who We Serve */}
      <section className="border-t border-line pt-10">
        <h2 className="mb-5 text-[1.375rem] font-bold leading-[1.3] text-ink sm:text-2xl">
          {t('about.serveTitle')}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
            <div className="flex items-center gap-2 text-brand-800">
              <Icon name="sprout" className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-ink">{t('about.serve.farmersTitle')}</h3>
            </div>
            <p className="mt-2 text-[14px] leading-[1.6] text-ink-muted sm:text-[15px]">
              {t('about.serve.farmersBody')}
            </p>
          </div>
          <div className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
            <div className="flex items-center gap-2 text-brand-800">
              <Icon name="basket" className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-ink">{t('about.serve.buyersTitle')}</h3>
            </div>
            <p className="mt-2 text-[14px] leading-[1.6] text-ink-muted sm:text-[15px]">
              {t('about.serve.buyersBody')}
            </p>
          </div>
          <div className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
            <div className="flex items-center gap-2 text-brand-800">
              <Icon name="learn" className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold text-ink">
                {t('about.serve.participantsTitle')}
              </h3>
            </div>
            <p className="mt-2 text-[14px] leading-[1.6] text-ink-muted sm:text-[15px]">
              {t('about.serve.participantsBody')}
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------- 6. Vision & 7. SDG Alignment */}
      <section className="border-t border-line pt-10">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            {t('app.name')}
          </p>
          <h2 className="mt-1 text-[1.375rem] font-bold leading-[1.3] text-ink sm:text-2xl">
            {t('about.visionTitle')}
          </h2>
          <p className="mt-2.5 text-[15px] leading-[1.65] text-ink sm:text-base">
            {t('about.visionBody')}
          </p>
        </div>

        <div id="sdg" className="mt-8 rounded-lg border border-line bg-surface-soft p-5 sm:p-7">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-800">
            <Icon name="landmark" className="h-4 w-4" />
            UN SDG 2.3
          </p>
          <h2 className="mt-1 text-[1.375rem] font-bold leading-[1.3] text-ink sm:text-2xl">
            {t('about.sdgTitle')}
          </h2>
          <p className="mt-2.5 max-w-4xl text-[14px] leading-[1.6] text-ink-muted sm:text-[15px]">
            {t('about.sdgBody')}
          </p>
        </div>
      </section>

      {/* ----------------------------------------- 8. Technology & Transparency */}
      <section className="rounded-lg border border-gov-200 bg-gov-50 p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2.5">
          <Icon name="shield" className="h-5 w-5 text-gov-700" />
          <h2 className="text-lg font-bold text-gov-900 sm:text-xl">{t('about.techTitle')}</h2>
          <DemoBadge />
        </div>
        <p className="mt-2.5 max-w-4xl text-[14px] leading-[1.6] text-gov-900 sm:text-[15px]">
          {t('about.techBody')}
        </p>
        <div className="mt-5 flex flex-col gap-2.5 xs:flex-row xs:flex-wrap">
          <Link to="/market" className="btn-primary text-sm">
            {t('guest.heroPrimaryCta')}
          </Link>
          <Link to="/login" className="btn-secondary text-sm">
            {t('auth.login')}
          </Link>
        </div>
      </section>
    </div>
  );
}
