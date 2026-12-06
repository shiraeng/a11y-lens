import { Link, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import ScanPage from './pages/ScanPage';
import { Logo } from './components/Logo';

/** Set VITE_REPO_URL at build time to show a link to the source code. */
const REPO_URL = import.meta.env.VITE_REPO_URL as string | undefined;

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="A11y Lens home">
          <Logo />
          <span>A11y Lens</span>
        </Link>
        <nav aria-label="Main">
          <a href="https://www.w3.org/WAI/standards-guidelines/wcag/" target="_blank" rel="noreferrer">
            About WCAG
          </a>
          {REPO_URL && (
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              Source on GitHub
            </a>
          )}
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/scans/:id" element={<ScanPage />} />
          <Route path="*" element={<p className="wrap empty">This page does not exist. <Link to="/">Start a new scan</Link>.</p>} />
        </Routes>
      </main>
      <footer className="site-footer">
        <p>
          A11y Lens checks WCAG 2.2 AA with axe-core, plus Hebrew, RTL and Israeli-regulation rules. Automated tools find roughly a third of
          accessibility problems – always test with a keyboard and a screen reader too.
        </p>
      </footer>
    </>
  );
}
