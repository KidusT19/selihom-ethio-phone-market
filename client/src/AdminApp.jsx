import { useEffect, useState } from 'react';
import { ExternalLink, Languages, ShieldCheck } from 'lucide-react';
import { TRANSLATIONS } from './i18n';
import AdminDashboard from './components/AdminDashboard';

export default function AdminApp() {
  const [lang, setLang] = useState('en');
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const storeUrl = `${window.location.protocol}//${window.location.hostname}:4000`;

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand-btn" style={{ cursor: 'default' }}>
            <span className="brand-mark" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            <span>
              <span className="brand-title">{t.brandName} · {t.adminTitle}</span>
              <span className="brand-sub">Isolated Admin Server (Port {window.location.port || '5000'})</span>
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
