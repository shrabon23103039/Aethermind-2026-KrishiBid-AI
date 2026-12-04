import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import BrandLogo from './BrandLogo.js';
import Footer from './Footer.js';
import { Icon } from './icons.js';
import { currentLocale, setLocale } from '../lib/i18n.js';
import { useAuth } from '../lib/auth.js';
import { primaryTabs, tabsForRole, type Tab } from '../lib/nav.js';

function OfflineBanner() {
  const { t } = useTranslation();
  const [offline, setOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const on = (): void => setOffline(false);
    const off = (): void => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (!offline) return null;

  // Told plainly rather than hidden: a farmer who does not know they are offline
  // will assume a queued bid was placed.
  return (
    <div className="bg-amber-500 px-4 py-2 text-center text-sm font-semibold text-white">
      {t('common.offline')}
    </div>
  );
}

function LocaleToggle({ dark = false }: { dark?: boolean }) {
  const locale = currentLocale();
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === 'bn' ? 'en' : 'bn')}
      className={`inline-flex min-h-touch min-w-[2.75rem] items-center justify-center rounded-lg px-2.5 py-1.5 text-sm font-semibold transition ${
        dark ? 'text-brand-100 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
      }`}
      aria-label={locale === 'bn' ? 'EN — Switch language to English' : 'বাং — বাংলায় ভাষা পরিবর্তন করুন'}
    >
      {locale === 'bn' ? 'EN' : 'বাং'}
    </button>
  );
}

/**
 * Compact Concept A lockup in the 64px top bar so the wordmark stays crisp without
 * shrinking the horizontal tagline below readable size.
 */
function HeaderBrand() {
  return <BrandLogo variant="compact" to="/" className="h-9 w-auto sm:h-10" />;
}

/**
 * A nav entry with a menu under it.
 *
 * Opens on hover for a mouse and on click for everything else, and the label itself is still a
 * link — a phone user's first instinct is to tap it, and a parent that only opens a menu leaves
 * them with no way to reach the section they asked for.
 *
 * Closes on blur rather than on a document listener: the whole thing lives inside one element, so
 * focus leaving it is exactly the signal, and there is no listener to leak.
 */
function NavDropdown({ tab }: { tab: Tab }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLAnchorElement>(null);

  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <NavLink
        ref={triggerRef}
        to={tab.to}
        end={tab.to === '/'}
        onClick={() => setOpen(false)}
        aria-expanded={open}
        className={({ isActive }) =>
          `flex min-h-touch items-center gap-1 2xl:gap-1.5 whitespace-nowrap rounded-lg px-2 2xl:px-3 py-2 text-xs 2xl:text-sm transition ${
            isActive
              ? 'bg-surface-soft font-semibold text-brand-800'
              : 'font-medium text-ink hover:bg-surface-soft hover:text-brand-800'
          }`
        }
      >
        <Icon name={tab.icon} className="h-4 w-4" />
        {t(`nav.${tab.key}`)}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          className={`h-3 w-3 transition ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </NavLink>

      {open && (
        <div className="absolute left-0 top-full w-52 pt-1.5">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl">
            {tab.children?.map((child) => (
              <NavLink
                key={child.to}
                to={child.to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-touch items-center gap-2.5 px-4 py-2.5 text-sm transition ${
                    isActive
                      ? 'bg-brand-50 font-semibold text-brand-800'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-brand-800'
                  }`
                }
              >
                <Icon name={child.icon} className="h-4 w-4" />
                {t(`nav.${child.key}`)}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * The signed-in user's own menu.
 *
 * Account moved here out of the nav row. Two doors to one page is a small waste on its own; the
 * cost was that it made the row seven items wide, and the last two labels wrapped onto a second
 * line — which is what made the header look broken rather than merely busy.
 *
 * Logout belongs here too. It was buried in the mobile sheet and had no desktop home at all, so
 * the only way to sign out on a laptop was to open a menu meant for small screens.
 */
function UserMenu({ name, onLogout }: { name: string; onLogout: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div
      className="relative hidden sm:block"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-touch items-center gap-2 rounded-lg py-1.5 pl-2.5 pr-1.5 text-sm text-slate-700 transition hover:bg-slate-100"
      >
        {/* The name is hidden below xl rather than truncated to nothing: a name clipped to
            "ডেমো ক্রেতা (Demo B…" tells you less than the avatar already does. */}
        <span className="hidden max-w-[9rem] truncate font-medium 2xl:block">{name}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <Icon name="account" className="h-4 w-4" />
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-full w-52 pt-1.5">
          <div className="overflow-hidden rounded-xl border border-slate-100 bg-white py-1.5 shadow-xl">
            <p className="truncate border-b border-slate-100 px-4 pb-2 pt-1 text-xs text-slate-600">
              {name}
            </p>
            <Link
              to="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
            >
              <Icon name="account" className="h-4 w-4" />
              {t('nav.account')}
            </Link>
            <Link
              to="/orders"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-brand-700"
            >
              <Icon name="orders" className="h-4 w-4" />
              {t('nav.orders')}
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-2.5 border-t border-slate-100 px-4 py-2.5 text-left text-sm text-slate-600 transition hover:bg-slate-50 hover:text-red-700"
            >
              <Icon name="arrowRight" className="h-4 w-4" />
              {t('auth.logout')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { t } = useTranslation();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  // Close the sheet on navigation, or it stays open over the page just opened.
  useEffect(() => setMenuOpen(false), [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  /**
   * Tabs come from the role, not a fixed list. A guest sees only the market, which is
   * deliberately public so prices are visible before signing up.
   */
  const tabs = tabsForRole(user?.role);
  const showFooter = !['/advisor', '/diagnose'].some((path) =>
    location.pathname.startsWith(path),
  );
  /** Bottom bar is thumb-reachable and cannot hold everything; five is already a lot. */
  const bottomTabs = primaryTabs(user?.role);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <OfflineBanner />

      {/**
       * One band, not two.
       *
       * The header and the nav rail were separate full-width green bars stacked on top of each
       * other — about 130px of solid colour before any content, and two edges competing to look
       * like the boundary of the page. Folding the links into the same row halves the height and
       * leaves a single, definite edge.
       */}
      {/**
       * White, with green as an accent rather than as the background.
       *
       * It was a saturated dark-green band across the top of every page. Two things were wrong
       * with that: it is the loudest element on a screen whose actual subject is photographs of
       * produce, and with white-on-green the only way to show an active tab was a slightly lighter
       * green, which is a weak signal. On white, the active tab can simply be green — the brand
       * colour then means "this is where you are" instead of meaning "this is a header".
       */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="app-container flex h-16 items-center gap-2">
          <HeaderBrand />

          {/* Inline, centred, and the reason the second rail is gone. */}
          <nav className="mx-auto hidden min-w-0 items-center gap-0.5 lg:flex">
            {tabs.map((tab) =>
              tab.children ? (
                <NavDropdown key={tab.to} tab={tab} />
              ) : (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1 2xl:gap-1.5 whitespace-nowrap rounded-lg px-2 2xl:px-3 py-2 text-xs 2xl:text-sm transition ${
                    isActive
                      ? 'bg-surface-soft font-semibold text-brand-800'
                      : 'font-medium text-ink-muted hover:bg-surface-soft hover:text-brand-800'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      name={tab.icon}
                      className="h-4 w-4"
                      strokeWidth={isActive ? 2.2 : 1.75}
                    />
                    {/* Nowrap on every label. "My Bids" and "My Account" were breaking onto a
                        second line, which is what made the bar look broken rather than full. */}
                    {t(`nav.${tab.key}`)}
                  </>
                )}
              </NavLink>
              ),
            )}
            
          </nav>

          <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
            <LocaleToggle />

            {user ? (
              <UserMenu name={user.name} onLogout={() => void logout()} />
            ) : (
              <div className="hidden items-center gap-1.5 sm:flex">
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-ink transition hover:bg-surface-soft hover:text-brand-800"
                >
                  {t('auth.login')}
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-900"
                >
                  {t('auth.register')}
                </Link>
              </div>
            )}

            {/* The overflow sheet carries what the bars cannot: secondary links on mobile,
                and the auth actions on a narrow screen. */}
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="flex min-h-touch min-w-[2.75rem] items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 lg:hidden"
              aria-label={t('nav.menu')}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-menu"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <>
                    <path d="m6 6 12 12" />
                    <path d="m18 6-12 12" />
                  </>
                ) : (
                  <>
                    <path d="M4 7h16" />
                    <path d="M4 12h16" />
                    <path d="M4 17h16" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile overflow sheet */}
        {menuOpen && (
          <div
            id="mobile-nav-menu"
            role="region"
            aria-label={t('nav.menu')}
            className="border-t border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden"
          >
            <div className="flex flex-col gap-0.5">
              {/* Children are flattened in, indented. There is no room for a hover menu on a
                  phone, and burying the two shops behind a tap would make them harder to reach
                  here than they were before the dropdown existed. */}
              {tabs.flatMap((link) => [
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                      isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon name={link.icon} className="h-4 w-4" />
                  {t(`nav.${link.key}`)}
                </NavLink>,
                ...(link.children ?? []).map((child) => (
                  <NavLink
                    key={child.to}
                    to={child.to}
                    className={({ isActive }) =>
                      `ml-6 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                        isActive ? 'bg-brand-50 text-brand-800' : 'text-slate-500 hover:bg-slate-100'
                      }`
                    }
                  >
                    <Icon name={child.icon} className="h-3.5 w-3.5" />
                    {t(`nav.${child.key}`)}
                  </NavLink>
                )),
              ])}
            </div>

            <div className="mt-3 border-t border-slate-200 pt-3">
              {user ? (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-red-700"
                >
                  {t('auth.logout')}
                </button>
              ) : (
                <div className="flex gap-2">
                  <Link to="/login" className="btn-secondary flex-1 text-sm">
                    {t('auth.login')}
                  </Link>
                  <Link
                    to="/signup"
                    className="btn flex-1 bg-brand-700 text-sm text-white hover:bg-brand-800"
                  >
                    {t('auth.register')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="app-container flex-1 py-5">
        <Outlet />
      </main>

      {/**
       * No footer on the advisor or the diagnosis screen.
       *
       * Both are working tools rather than pages to read: the advisor is a conversation that
       * grows downward and the diagnosis screen ends in a result you act on. A site footer under
       * either one puts marketing links directly beneath a farmer's answer, and on the advisor it
       * would sit under a thread that never really ends.
       *
       * The footer carries the bottom padding the main used to, so these two restore it.
       */}
      {showFooter ? (
        <Footer />
      ) : (
        <div className="pb-24 lg:pb-10" aria-hidden="true" />
      )}

      {/* Mobile bottom nav — thumb-reachable, which the top of the screen is not. */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex">
          {bottomTabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex min-h-touch flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium transition ${
                  isActive ? 'font-semibold text-brand-800' : 'text-ink-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                      isActive ? 'bg-brand-100 text-brand-800' : ''
                    }`}
                  >
                    <Icon name={tab.icon} className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.75} />
                  </span>
                  <span className="truncate max-w-[4.5rem]">{t(`nav.${tab.key}`)}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
