import { useEffect, useState } from 'react';
import { ExternalLink, Languages } from 'lucide-react';
import { TRANSLATIONS } from './i18n';
import AdminDashboard from './components/AdminDashboard';
import BrandLogo from './components/BrandLogo';

export default function AdminApp() {
  const [lang, setLang] = useState('en');
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const storeUrl =
    window.location.port === '5000'
      ? `${window.location.protocol}//${window.location.hostname}:4000`
      : '/';

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-btn" style={{ cursor: 'default' }}>
            <BrandLogo size={46} />
            <span className="brand-text-group">
              <span className="brand-title">
                Super Phone <span className="brand-title-accent">Market</span>
              </span>
              <span className="brand-sub">
                <span className="brand-live-dot" aria-hidden="true" />
                {t.adminTitle} · Port {window.location.port || '5000'}
              </span>
            </span>
          </div>

          <div className="header-nav">
            <a className="btn btn-outline btn-sm" href={storeUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              Open User Store
            </a>
            <button
              type="button"
              className="lang-toggle"
              onClick={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
              aria-label="Switch language"
            >
              <Languages size={15} />
              {lang === 'en' ? 'አማርኛ' : 'EN'}
            </button>
          </div>
        </div>
      </header>

      <main className="container main-content">
        <AdminDashboard t={t} />
      </main>
    </>
  );
}
