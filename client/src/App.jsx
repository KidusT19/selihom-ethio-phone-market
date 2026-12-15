import { useCallback, useEffect, useMemo, useState } from 'react';
import { BellRing, Download, Heart, PlusCircle, Search, Send } from 'lucide-react';
import { fetchListings, submitBuyerRequest } from './api';
import { TRANSLATIONS, formatBirr, formatPostDate } from './i18n';
import Header from './components/Header';
import PhoneCard from './components/PhoneCard';
import PhoneDetailDialog from './components/PhoneDetailDialog';
import SellPhonePage from './components/SellPhonePage';
import ModalDialog from './components/ModalDialog';
import Footer from './components/Footer';

const SEEN_NOTIFS_KEY = 'spm_seen_notifs';
const SAVED_PHONES_KEY = 'spm_saved_phones';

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
  const [savedOnly, setSavedOnly] = useState(false);

  const [selectedPhone, setSelectedPhone] = useState(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [reqForm, setReqForm] = useState({
    buyerName: '',
    contact: '',
    desiredModel: '',
    maxBudgetEtb: '',
    notes: ''
  });
  const [reqSending, setReqSending] = useState(false);
  const [reqMsg, setReqMsg] = useState('');
  const [reqErr, setReqErr] = useState('');

  const [installPrompt, setInstallPrompt] = useState(null);

  const [seenKeys, setSeenKeys] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SEEN_NOTIFS_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [savedIds, setSavedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_PHONES_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(SAVED_PHONES_KEY, JSON.stringify(savedIds));
  }, [savedIds]);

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

  function toggleSave(id) {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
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

  // Auto-refresh when returning from the Admin tab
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

  const visibleListings = useMemo(() => {
    if (!savedOnly) return listings;
    return listings.filter((item) => savedIds.includes(item.id));
  }, [listings, savedOnly, savedIds]);

  function openNotifications() {
    setNotifOpen(true);
  }

  function closeNotifications() {
    setNotifOpen(false);
    markSeen(unreadNotifications.map((n) => n.key));
  }

  function openRequestModal(prefillModel = '') {
    setReqMsg('');
    setReqErr('');
    setReqForm((prev) => ({ ...prev, desiredModel: prefillModel || prev.desiredModel }));
    setRequestOpen(true);
  }

  async function handleRequestSubmit(e) {
    e.preventDefault();
    setReqSending(true);
    setReqErr('');
    setReqMsg('');
    try {
      const res = await submitBuyerRequest(reqForm);
      setReqMsg(res.message);
      setReqForm({ buyerName: '', contact: '', desiredModel: '', maxBudgetEtb: '', notes: '' });
    } catch (err) {
      setReqErr(err.message);
    } finally {
      setReqSending(false);
    }
  }

  function resetFilters() {
    setSearch('');
    setBrand('all');
    setSort('newest');
    setAvailableOnly(false);
    setSavedOnly(false);
  }

  return (
    <div className="app-shell">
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

      <main className="container main-content" style={{ flex: 1 }}>
        {view === 'market' && (
          <>
            <search className="search-bar">
              <form onSubmit={(e) => e.preventDefault()}>
                <div className="search-row search-row-3">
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
                </div>

                <div className="filter-subrow">
                  <div className="filter-chips">
                    <button
                      type="button"
                      className="chip-toggle chip-sm"
                      aria-pressed={availableOnly}
                      onClick={() => setAvailableOnly((v) => !v)}
                    >
                      {t.availableOnly}
                    </button>

                    <button
                      type="button"
                      className="chip-toggle chip-sm"
                      aria-pressed={savedOnly}
                      onClick={() => setSavedOnly((v) => !v)}
                    >
                      <Heart size={14} fill={savedOnly ? 'currentColor' : 'none'} />
                      {t.savedOnly} ({savedIds.length})
                    </button>
                  </div>

                  <button
                    type="button"
                    className="link-action-btn"
                    onClick={() => openRequestModal(search)}
                  >
                    <BellRing size={14} />
                    {t.requestPhoneBtn}
                  </button>
                </div>
              </form>
            </search>

            {errorMsg && (
              <div className="alert-banner alert-error" role="alert">
                {errorMsg}
              </div>
            )}

            {loading && !listings.length ? (
              <p>Loading...</p>
            ) : visibleListings.length === 0 ? (
              <div className="page-card" style={{ textAlign: 'center' }}>
                <p style={{ marginTop: 0 }}>{t.noResults}</p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-primary" onClick={resetFilters}>
                    {t.resetFilters}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => openRequestModal(search)}
                  >
                    <BellRing size={15} />
                    {t.requestPhoneBtn}
                  </button>
                </div>
              </div>
            ) : (
              <div className="phone-grid">
                {visibleListings.map((phone) => (
                  <PhoneCard
                    key={phone.id}
                    phone={phone}
                    t={t}
                    isSaved={savedIds.includes(phone.id)}
                    onToggleSave={toggleSave}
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

      <Footer t={t} />

      <PhoneDetailDialog
        phone={selectedPhone}
        allListings={listings}
        onSelectPhone={openPhoneDetail}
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

      <ModalDialog
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title={t.requestPhoneTitle}
      >
        {reqMsg && (
          <div className="alert-banner alert-success" role="status">
            {reqMsg}
          </div>
        )}
        {reqErr && (
          <div className="alert-banner alert-error" role="alert">
            {reqErr}
          </div>
        )}

        <form className="form-grid" onSubmit={handleRequestSubmit}>
          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="breq-name">Your Name *</label>
              <input
                id="breq-name"
                required
                value={reqForm.buyerName}
                onChange={(e) => setReqForm({ ...reqForm, buyerName: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="breq-contact">Phone or Telegram *</label>
              <input
                id="breq-contact"
                required
                placeholder="09... or @username"
                value={reqForm.contact}
                onChange={(e) => setReqForm({ ...reqForm, contact: e.target.value })}
              />
            </div>
          </div>

          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="breq-model">Desired Phone *</label>
              <input
                id="breq-model"
                required
                placeholder="e.g., iPhone 13, Samsung A55"
                value={reqForm.desiredModel}
                onChange={(e) => setReqForm({ ...reqForm, desiredModel: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="breq-budget">Max Budget (Birr) *</label>
              <input
                id="breq-budget"
                required
                inputmode="numeric"
                pattern="[\d,]{3,9}"
                placeholder="40000"
                value={reqForm.maxBudgetEtb}
                onChange={(e) => setReqForm({ ...reqForm, maxBudgetEtb: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="breq-notes">Notes (Optional)</label>
            <textarea
              id="breq-notes"
              placeholder="Storage, color, original display..."
              value={reqForm.notes}
              onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={reqSending}>
            {reqSending ? 'Saving...' : t.requestPhoneBtn}
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
