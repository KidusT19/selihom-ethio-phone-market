import { useState } from 'react';
import { Check, CheckCircle2, Copy, Search, Send, UploadCloud, X } from 'lucide-react';
import { submitSellerPhone, trackSubmission } from '../api';
import { formatBirr } from '../i18n';
import { applyMarketWatermark } from '../utils/watermark';

const INITIAL_FORM = {
  brand: 'Samsung',
  model: '',
  storage: '128 GB',
  ram: '8 GB',
  askingPriceEtb: '',
  conditionSummary: 'Original Display',
  description: '',
  neighborhood: 'Adama',
  sellerName: '',
  sellerPhone: '',
  sellerTelegram: ''
};

export default function SellPhonePage({ t, onBackToMarket }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submissionId, setSubmissionId] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  // Seller Submission Status Tracker
  const [trackCode, setTrackCode] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackErr, setTrackErr] = useState('');
  const [tracking, setTracking] = useState(false);

  function handleFileChange(e) {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    const nextFiles = [...files, ...picked].slice(0, 5);
    previews.forEach((url) => URL.revokeObjectURL(url));
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
    e.target.value = '';
  }

  function removePhoto(index) {
    URL.revokeObjectURL(previews[index]);
    setFiles(files.filter((_, i) => i !== index));
    setPreviews(previews.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    if (files.length < 2) {
      setErrorMsg('Please attach at least 2 photos of the phone (front & back).');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      const processed = await Promise.all(
        files.map((f) => applyMarketWatermark(f, 'Super Phone Market'))
      );
      processed.forEach((file) => fd.append('photos', file));

      const res = await submitSellerPhone(fd);
      setSubmissionId(res.submissionId || '');
      setTrackCode(res.submissionId || '');
      setForm(INITIAL_FORM);
      previews.forEach((url) => URL.revokeObjectURL(url));
      setFiles([]);
      setPreviews([]);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTrack(e) {
    e.preventDefault();
    if (!trackCode.trim()) return;
    setTracking(true);
    setTrackErr('');
    setTrackResult(null);
    try {
      const res = await trackSubmission(trackCode);
      setTrackResult(res);
    } catch (err) {
      setTrackErr(err.message);
    } finally {
      setTracking(false);
    }
  }

  function copyCode() {
    navigator.clipboard?.writeText(submissionId).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }).catch(() => {});
  }

  if (submissionId) {
    return (
      <section className="page-card" style={{ textAlign: 'center' }} aria-live="polite">
        <CheckCircle2 size={48} color="#10b981" style={{ marginInline: 'auto', marginBottom: 10 }} />
        <h1 style={{ marginTop: 0 }}>{t.sellSuccessTitle}</h1>
        <p style={{ color: 'var(--ink-muted)' }}>{t.sellSuccessBody}</p>

        <div className="track-code-pill">
          <code>{submissionId}</code>
          <button type="button" className="btn btn-outline btn-sm" onClick={copyCode}>
            {copiedCode ? <Check size={14} /> : <Copy size={14} />}
            {copiedCode ? 'Copied' : 'Copy Code'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={onBackToMarket}>
            {t.navMarket}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => setSubmissionId('')}>
            {t.submitAnother}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <section className="page-card">
        <h2 style={{ margin: '0 0 0.65rem', fontSize: '1.08rem' }}>{t.trackTitle}</h2>
        <form className="track-row" onSubmit={handleTrack}>
          <input
            type="text"
            aria-label="Submission tracking code"
            placeholder={t.trackPlaceholder}
            value={trackCode}
            onChange={(e) => setTrackCode(e.target.value)}
          />
          <button type="submit" className="btn btn-outline" disabled={tracking}>
            <Search size={16} />
            {tracking ? '...' : t.trackBtn}
          </button>
        </form>

        {trackErr && (
          <div className="alert-banner alert-error" style={{ marginTop: 10, marginBottom: 0 }}>
            {trackErr}
          </div>
        )}

        {trackResult && (
          <div className="alert-banner alert-info" style={{ marginTop: 10, marginBottom: 0 }}>
            <strong>{trackResult.model}</strong> ({formatBirr(trackResult.askingPriceEtb)} {t.birr}) —{' '}
            {trackResult.status === 'approved'
              ? `Live on Market (${(trackResult.listingStatus || 'available').toUpperCase()})`
              : trackResult.status === 'rejected'
              ? `Not Approved${trackResult.adminNote ? `: ${trackResult.adminNote}` : ''}`
              : 'Pending Admin Review'}
            {trackResult.publishedListingId && (
              <>
                {' · '}
                <a href={`/?phone=${encodeURIComponent(trackResult.publishedListingId)}`}>View Listing</a>
              </>
            )}
          </div>
        )}
      </section>

      <section className="page-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <div>
            <h1 style={{ margin: '0 0 0.25rem', fontSize: '1.4rem' }}>{t.sellTitle}</h1>
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.94rem' }}>{t.sellSubtitle}</p>
          </div>
          <a
            className="btn btn-outline btn-sm"
            href="https://t.me/yikuneni_19_21"
            target="_blank"
            rel="noreferrer"
          >
            <Send size={15} />
            @yikuneni_19_21
          </a>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-error" role="alert">
            {errorMsg}
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="sell-brand">Brand *</label>
              <select
                id="sell-brand"
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              >
                <option value="Samsung">Samsung</option>
                <option value="iPhone">iPhone</option>
                <option value="Xiaomi">Xiaomi</option>
                <option value="Tecno">Tecno</option>
                <option value="Infinix">Infinix</option>
                <option value="Google">Google</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="sell-model">Phone Model *</label>
              <input
                id="sell-model"
                type="text"
                required
                placeholder="Samsung A16 5G"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
              />
              <span className="error-msg">Enter phone model.</span>
            </div>
          </div>

          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="sell-storage">Storage *</label>
              <select
                id="sell-storage"
                required
                value={form.storage}
                onChange={(e) => setForm({ ...form, storage: e.target.value })}
              >
                <option value="64 GB">64 GB</option>
                <option value="128 GB">128 GB</option>
                <option value="256 GB">256 GB</option>
                <option value="512 GB">512 GB</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="sell-ram">RAM</label>
              <select
                id="sell-ram"
                value={form.ram}
                onChange={(e) => setForm({ ...form, ram: e.target.value })}
              >
                <option value="4 GB">4 GB</option>
                <option value="6 GB">6 GB</option>
                <option value="8 GB">8 GB</option>
                <option value="12 GB">12 GB</option>
              </select>
            </div>
          </div>

          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="sell-price">Price (Birr) *</label>
              <input
                id="sell-price"
                type="text"
                inputmode="numeric"
                pattern="[\d,]{3,9}"
                required
                placeholder="27500"
                value={form.askingPriceEtb}
                onChange={(e) => setForm({ ...form, askingPriceEtb: e.target.value })}
              />
              <span className="error-msg">Numbers only (e.g. 27500).</span>
            </div>

            <div className="field">
              <label htmlFor="sell-condition">Condition</label>
              <input
                id="sell-condition"
                type="text"
                placeholder="Original Display"
                value={form.conditionSummary}
                onChange={(e) => setForm({ ...form, conditionSummary: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="sell-desc">Description *</label>
            <textarea
              id="sell-desc"
              required
              placeholder="Describe battery, display, scratches, accessories..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <span className="error-msg">Please write a short description.</span>
          </div>

          <div className="field">
            <label htmlFor="sell-photos">Phone Photos * (At least 2 photos required, max 5)</label>
            <input
              id="sell-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
            />
            <span style={{ fontSize: '0.82rem', color: files.length >= 2 ? 'var(--available-ink)' : 'var(--ink-soft)', fontWeight: 600 }}>
              {files.length} / 2 minimum photos attached
            </span>
            {previews.length > 0 && (
              <div className="gallery-thumbs">
                {previews.map((src, i) => (
                  <div key={src} className="thumb-wrap">
                    <img src={src} alt={`Preview ${i + 1}`} />
                    <button
                      type="button"
                      className="thumb-remove"
                      aria-label={`Remove photo ${i + 1}`}
                      onClick={() => removePhoto(i)}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="seller-name">Your Name *</label>
              <input
                id="seller-name"
                type="text"
                required
                autocomplete="name"
                value={form.sellerName}
                onChange={(e) => setForm({ ...form, sellerName: e.target.value })}
              />
              <span className="error-msg">Enter your name.</span>
            </div>

            <div className="field">
              <label htmlFor="seller-phone">Your Phone *</label>
              <input
                id="seller-phone"
                type="tel"
                inputmode="tel"
                required
                placeholder="09..."
                value={form.sellerPhone}
                onChange={(e) => setForm({ ...form, sellerPhone: e.target.value })}
              />
              <span className="error-msg">Enter your phone number.</span>
            </div>
          </div>

          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="seller-tg">Telegram Username</label>
              <input
                id="seller-tg"
                type="text"
                placeholder="@username"
                value={form.sellerTelegram}
                onChange={(e) => setForm({ ...form, sellerTelegram: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="seller-area">Location in Adama</label>
              <input
                id="seller-area"
                type="text"
                placeholder="Adama"
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-emerald" disabled={submitting}>
            <UploadCloud size={18} />
            {submitting ? 'Sending...' : 'Send to Admin'}
          </button>
        </form>
      </section>
    </div>
  );
}
