import { Link, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import ScanPage from './pages/ScanPage';
import { Logo } from './components/Logo';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { useI18n } from './i18n/I18nProvider';

/** Set VITE_REPO_URL at build time to show a link to the source code. */
const REPO_URL = import.meta.env.VITE_REPO_URL as string | undefined;

export default function App() {
  const { t } = useI18n();
  return (
    <>
      <a className="skip-link" href="#main">
        {t('app.skip')}
      </a>
      <header className="site-header">
        <Link to="/" className="brand" aria-label={t('app.homeLabel')}>
          <Logo />
          <span>A11y Lens</span>
        </Link>
        <nav aria-label={t('app.navLabel')}>
          <a href="https://www.w3.org/WAI/standards-guidelines/wcag/" target="_blank" rel="noreferrer">
            {t('app.nav.wcag')}
          </a>
          {REPO_URL && (
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              {t('app.nav.source')}
            </a>
          )}
          <LanguageSwitcher />
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/scans/:id" element={<ScanPage />} />
          <Route
            path="*"
            element={
              <p className="wrap empty">
                {t('app.notFound')} <Link to="/">{t('app.newScan')}</Link>
              </p>
            }
          />
        </Routes>
      </main>
      <footer className="site-footer">
        <p>{t('app.footer')}</p>
      </footer>
    </>
  );
}
