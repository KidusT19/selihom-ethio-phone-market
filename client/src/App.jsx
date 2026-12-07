import { useCallback, useEffect, useState } from 'react';
import { PlusCircle, Search, Send } from 'lucide-react';
import { fetchListings } from './api';
import { TRANSLATIONS } from './i18n';
import Header from './components/Header';
import PhoneCard from './components/PhoneCard';
import PhoneDetailDialog from './components/PhoneDetailDialog';
import SellPhonePage from './components/SellPhonePage';

export default function App() {
  const [lang, setLang] = useState('en');
  const [view, setView] = useState('market'); // 'market' | 'sell'
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedPhone, setSelectedPhone] = useState(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const loadPhones = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetchListings({
        search,
        brand,
        status: availableOnly ? 'available' : 'all'
      });
      setListings(res.listings || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, brand, availableOnly]);

  useEffect(() => {
    loadPhones();
  }, [loadPhones]);

  function resetFilters() {
    setSearch('');
    setBrand('all');
    setAvailableOnly(false);
  }

  return (
    <>
      <Header
        t={t}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'am' : 'en'))}
        view={view}
        onNavigate={setView}
      />

      {view === 'market' && (
        <section className="hero-strip">
          <div className="container hero-strip-inner">
            <h1>{t.heroTitle}</h1>
            <div className="hero-actions">
              <button type="button" className="btn btn-emerald" onClick={() => setView('sell')}>
                <PlusCircle size={17} />
                {t.sellCta}
              </button>
              <a
                className="btn btn-outline"
                href="https://t.me/SuperPhoneMarket"
                target="_blank"
                rel="noreferrer"
              >
                <Send size={16} />
                {t.channelCta}
              </a>
            </div>
          </div>
        </section>
      )}

      <main className="container main-content">
        {view === 'market' && (
          <>
            <search className="search-bar">
              <form className="search-row" onSubmit={(e) => e.preventDefault()}>
                <div className="search-input-wrap">
                  <Search size={18} className="search-icon" />
                  <input
                    type="search"
                    aria-label="Search phones"
                    placeholder={t.searchPlaceholder}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <select
                  aria-label="Filter by brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                >
                  <option value="all">{t.allBrands}</option>
                  <option value="Samsung">Samsung</option>
                  <option value="Apple">Apple</option>
                  <option value="Xiaomi">Xiaomi</option>
                  <option value="Tecno">Tecno</option>
                  <option value="Google">Google</option>
                </select>

                <button
                  type="button"
                  className="chip-toggle"
                  aria-pressed={availableOnly}
                  onClick={() => setAvailableOnly((v) => !v)}
                >
                  {t.availableOnly}
                </button>
              </form>
            </search>

            {errorMsg && (
              <div className="alert-banner alert-error" role="alert">
                {errorMsg}
              </div>
            )}

            {loading && !listings.length ? (
              <p>Loading...</p>
            ) : listings.length === 0 ? (
              <div className="page-card" style={{ textAlign: 'center' }}>
                <p style={{ marginTop: 0 }}>{t.noResults}</p>
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <div className="phone-grid">
                {listings.map((phone) => (
                  <PhoneCard
                    key={phone.id}
                    phone={phone}
                    t={t}
                    onInspect={setSelectedPhone}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {view === 'sell' && (
          <SellPhonePage t={t} onBackToMarket={() => setView('market')} />
        )}
      </main>

      <PhoneDetailDialog
        phone={selectedPhone}
        onClose={() => setSelectedPhone(null)}
        t={t}
      />
    </>
  );
}
