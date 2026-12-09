import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, PlusCircle, Search, Send } from 'lucide-react';
import { fetchListings } from './api';
import { TRANSLATIONS, formatBirr, formatPostDate } from './i18n';
import Header from './components/Header';
import PhoneCard from './components/PhoneCard';
import PhoneDetailDialog from './components/PhoneDetailDialog';
import SellPhonePage from './components/SellPhonePage';
import ModalDialog from './components/ModalDialog';

const SEEN_NOTIFS_KEY = 'spm_seen_notifs';

export default function App() {
  const [lang, setLang] = useState('en');
  const [view, setView] = useState('market'); // 'market' | 'sell'
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState('all');
  const [sort, setSort] = useState('newest');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [selectedPhone, setSelectedPhone] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [seenKeys, setSeenKeys] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SEEN_NOTIFS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function handleInstallApp() {
    if (!installPrompt) return;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    if (choice?.outcome === 'accepted') setInstallPrompt(null);
  }

  const loadPhones = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetchListings({
        search,
        brand,
        sort,
        status: availableOnly ? 'available' : 'all'
      });
      setListings(res.listings || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, brand, sort, availableOnly]);

  useEffect(() => {
    loadPhones();
  }, [loadPhones]);

  // Open direct share link /?phone=<id> automatically
  useEffect(() => {
    if (!listings.length) return;
    const phoneId = new URLSearchParams(window.location.search).get('phone');
    if (phoneId) {
      const match = listings.find((l) => l.id === phoneId);
      if (match) setSelectedPhone(match);
    }
  }, [listings]);

  function markSeen(keys) {
    if (!keys.length) return;
    setSeenKeys((prev) => {
      const next = Array.from(new Set([...prev, ...keys]));
      localStorage.setItem(SEEN_NOTIFS_KEY, JSON.stringify(next));
      return next;
    });
  }

  function openPhoneDetail(phone) {
    markSeen([`${phone.id}:${phone.status}`]);
    setSelectedPhone(phone);
    const url = new URL(window.location.href);
    url.searchParams.set('phone', phone.id);
    window.history.replaceState({}, '', url);
  }

  function closePhoneDetail() {
    setSelectedPhone(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('phone');
    window.history.replaceState({}, '', url);
  }

  // Auto-refresh when returning from the Admin tab so new posts appear immediately
  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        loadPhones();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [loadPhones]);

  const unreadNotifications = useMemo(() => {
    return [...listings]
      .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt))
      .map((phone) => ({
        key: `${phone.id}:${phone.status}`,
        phone
      }))
      .filter((n) => !seenKeys.includes(n.key))
      .slice(0, 10);
  }, [listings, seenKeys]);

  const unreadCount = unreadNotifications.length;

  function openNotifications() {
    setNotifOpen(true);
  }

  function closeNotifications() {
    setNotifOpen(false);
    markSeen(unreadNotifications.map((n) => n.key));
  }

  function resetFilters() {
    setSearch('');
    setBrand('all');
    setSort('newest');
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
        unreadCount={unreadCount}
        onOpenNotifications={openNotifications}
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
              {installPrompt && (
                <button type="button" className="btn btn-primary" onClick={handleInstallApp}>
                  <Download size={16} />
                  {t.installApp}
                </button>
              )}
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
                    className="search-input"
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
                  <option value="iPhone">iPhone</option>
                  <option value="Xiaomi">Xiaomi</option>
                  <option value="Tecno">Tecno</option>
                  <option value="Infinix">Infinix</option>
                  <option value="Google">Google</option>
                </select>

                <select
                  aria-label="Sort phones"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="newest">{t.sortNewest}</option>
                  <option value="price_asc">{t.sortPriceAsc}</option>
                  <option value="price_desc">{t.sortPriceDesc}</option>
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
                    onInspect={openPhoneDetail}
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
        onClose={closePhoneDetail}
        t={t}
      />

      <ModalDialog
        open={notifOpen}
        onClose={closeNotifications}
        title={t.notifications}
      >
        {unreadNotifications.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>{t.noNotifications}</p>
        ) : (
          <div className="notif-list">
            {unreadNotifications.map(({ key, phone }) => {
              const statusLabel =
                phone.status === 'sold'
                  ? t.sold
                  : phone.status === 'reserved'
                  ? t.reserved
                  : t.available;
              const statusClass =
                phone.status === 'sold'
                  ? 'status-sold'
                  : phone.status === 'reserved'
                  ? 'status-reserved'
                  : 'status-available';
              return (
                <button
                  key={key}
                  type="button"
                  className="notif-item"
                  onClick={() => {
                    closeNotifications();
                    openPhoneDetail(phone);
                  }}
                >
                  <img
                    className="notif-thumb"
                    src={phone.images?.[0] || '/samples/samsung-a16.svg'}
                    alt={phone.model}
                  />
                  <span style={{ flex: 1, textAlign: 'start' }}>
                    <strong style={{ display: 'block' }}>{phone.model}</strong>
                    <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                      {formatBirr(phone.priceEtb)} {t.birr} · {phone.storage} · {formatPostDate(phone.createdAt, true)}
                    </span>
                  </span>
                  <span className={`status-badge ${statusClass}`} style={{ position: 'static', boxShadow: 'none' }}>
                    {statusLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </ModalDialog>
    </>
  );
}
