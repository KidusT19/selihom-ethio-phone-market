import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Calendar,
  Check,
  Copy,
  MapPin,
  PhoneCall,
  Send,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import ModalDialog from './ModalDialog';
import { submitHoldRequest } from '../api';
import { formatBirr, formatPostDate } from '../i18n';

export default function PhoneDetailDialog({
  phone,
  allListings = [],
  onSelectPhone,
  onClose,
  t
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);

  const [holdOpen, setHoldOpen] = useState(false);
  const [holdForm, setHoldForm] = useState({ buyerName: '', buyerPhone: '', note: '' });
  const [holdSubmitting, setHoldSubmitting] = useState(false);
  const [holdMsg, setHoldMsg] = useState('');
  const [holdErr, setHoldErr] = useState('');

  useEffect(() => {
    setActiveIndex(0);
    setZoomed(false);
    setCopied(false);
    setHoldOpen(false);
    setHoldMsg('');
    setHoldErr('');
    setHoldForm({ buyerName: '', buyerPhone: '', note: '' });
  }, [phone]);

  const similarPhones = useMemo(() => {
    if (!phone || phone.status !== 'sold') return [];
    const candidates = allListings.filter(
      (item) => item.id !== phone.id && item.status === 'available'
    );
    const sameBrand = candidates.filter(
      (item) => item.brand.toLowerCase() === phone.brand.toLowerCase()
    );
    const others = candidates
      .filter((item) => item.brand.toLowerCase() !== phone.brand.toLowerCase())
      .sort(
        (a, b) =>
          Math.abs((a.priceEtb || 0) - (phone.priceEtb || 0)) -
          Math.abs((b.priceEtb || 0) - (phone.priceEtb || 0))
      );
    return [...sameBrand, ...others].slice(0, 3);
  }, [phone, allListings]);

  if (!phone) {
    return <ModalDialog open={false} onClose={onClose} title="" />;
  }

  const images = phone.images?.length ? phone.images : ['/samples/samsung-a16.svg'];
  const shareUrl = `${window.location.origin}/?phone=${encodeURIComponent(phone.id)}`;
  const tgUsername = (phone.contactTelegram || '@yikuneni_19_21').replace(/^@/, '');
  const telNumber = (phone.contactPhone || '0981898606').replace(/\s+/g, '');
  const msgText = encodeURIComponent(
    `Hello! I want to buy ${phone.model} (${phone.storage}/${phone.ram}) - ${formatBirr(phone.priceEtb)} Birr\n${shareUrl}`
  );
  const hasPriceDrop =
    phone.previousPriceEtb && phone.previousPriceEtb > phone.priceEtb && phone.status !== 'sold';

  const statusLabel =
    phone.status === 'sold' ? t.sold : phone.status === 'reserved' ? t.reserved : t.available;
  const statusClass =
    phone.status === 'sold'
      ? 'status-sold'
      : phone.status === 'reserved'
      ? 'status-reserved'
      : 'status-available';

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked fallback ignored
    }
  }

  async function handleHoldSubmit(e) {
    e.preventDefault();
    setHoldSubmitting(true);
    setHoldErr('');
    setHoldMsg('');
    try {
      await submitHoldRequest({
        listingId: phone.id,
        buyerName: holdForm.buyerName,
        buyerPhone: holdForm.buyerPhone,
        note: holdForm.note
      });
      setHoldMsg(t.holdSent);
      setHoldOpen(false);
    } catch (err) {
      setHoldErr(err.message);
    } finally {
      setHoldSubmitting(false);
    }
  }

  return (
    <ModalDialog open={Boolean(phone)} onClose={onClose} title={phone.model}>
      <div className="detail-grid">
        <div>
          <button
            type="button"
            className={`gallery-main ${zoomed ? 'zoomed' : ''}`}
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? t.zoomOut : t.tapToZoom}
          >
            <img src={images[activeIndex]} alt={phone.model} />
            <span className="zoom-pill">
              {zoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
              {zoomed ? t.zoomOut : t.tapToZoom}
            </span>
          </button>

          {images.length > 1 && (
            <div className="gallery-thumbs">
              {images.map((src, idx) => (
                <button
                  key={src + idx}
                  type="button"
                  className="thumb-btn"
                  aria-current={idx === activeIndex ? 'true' : undefined}
                  onClick={() => {
                    setActiveIndex(idx);
                    setZoomed(false);
                  }}
                >
                  <img src={src} alt={`${phone.model} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--primary)' }}>
                {formatBirr(phone.priceEtb)} {t.birr}
              </span>
              {hasPriceDrop && (
                <span className="card-old-price" style={{ fontSize: '0.95rem' }}>
                  {formatBirr(phone.previousPriceEtb)} {t.birr}
                </span>
              )}
            </div>
            <span className={`status-badge ${statusClass}`} style={{ position: 'static', boxShadow: 'none' }}>
              {statusLabel}
            </span>
          </div>

          <div className="spec-row">
            <span className="spec-pill">{phone.storage} / {phone.ram}</span>
            <span className="spec-pill">{phone.conditionSummary}</span>
            {phone.batteryHealth && <span className="spec-pill">Battery: {phone.batteryHealth}</span>}
            {phone.neighborhood && (
              <span className="spec-pill">
                <MapPin size={13} /> {phone.neighborhood}
              </span>
            )}
            {phone.createdAt && (
              <span className="spec-pill">
                <Calendar size={13} /> {t.postedOn}: {formatPostDate(phone.createdAt, true)}
              </span>
            )}
          </div>

          {phone.description && (
            <p style={{ color: 'var(--ink-muted)', marginTop: 8 }}>{phone.description}</p>
          )}

          {phone.status === 'sold' ? (
            <>
              <div className="alert-banner alert-error" style={{ marginTop: 16 }}>
                {t.soldBanner}
              </div>

              {similarPhones.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <strong style={{ display: 'block', marginBottom: 8, fontSize: '0.92rem' }}>
                    {t.similarPhones}
                  </strong>
                  <div className="notif-list">
                    {similarPhones.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="notif-item"
                        onClick={() => onSelectPhone?.(item)}
                      >
                        <img
                          className="notif-thumb"
                          src={item.images?.[0] || '/samples/samsung-a16.svg'}
                          alt={item.model}
                        />
                        <span style={{ flex: 1, textAlign: 'start' }}>
                          <strong style={{ display: 'block' }}>{item.model}</strong>
                          <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                            {formatBirr(item.priceEtb)} {t.birr} · {item.storage}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="contact-actions">
              <a className="btn btn-emerald" href={`tel:${telNumber}`}>
                <PhoneCall size={17} />
                {t.callAdmin} ({telNumber})
              </a>

              <a
                className="btn btn-primary"
                href={`https://t.me/${tgUsername}?text=${msgText}`}
                target="_blank"
                rel="noreferrer"
              >
                <Send size={17} />
                {t.telegramDm} (@{tgUsername})
              </a>

              {phone.status === 'available' && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setHoldOpen((v) => !v)}
                >
                  <BookmarkCheck size={16} />
                  {t.requestHold}
                </button>
              )}
            </div>
          )}

          {holdMsg && (
            <div className="alert-banner alert-success" style={{ marginTop: 10 }} role="status">
              {holdMsg}
            </div>
          )}

          {holdOpen && phone.status === 'available' && (
            <form className="hold-box form-grid" onSubmit={handleHoldSubmit}>
              {holdErr && <div className="alert-banner alert-error">{holdErr}</div>}
              <div className="field">
                <label htmlFor="hold-name">Your Name *</label>
                <input
                  id="hold-name"
                  required
                  value={holdForm.buyerName}
                  onChange={(e) => setHoldForm({ ...holdForm, buyerName: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="hold-phone">Phone / Telegram *</label>
                <input
                  id="hold-phone"
                  required
                  placeholder="09... or @username"
                  value={holdForm.buyerPhone}
                  onChange={(e) => setHoldForm({ ...holdForm, buyerPhone: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="hold-note">When are you coming? (Optional)</label>
                <input
                  id="hold-note"
                  placeholder="e.g. Today at 4 PM in Adama"
                  value={holdForm.note}
                  onChange={(e) => setHoldForm({ ...holdForm, note: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={holdSubmitting}>
                {holdSubmitting ? 'Sending...' : 'Confirm Hold Request'}
              </button>
            </form>
          )}

          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ marginTop: 10, inlineSize: '100%' }}
            onClick={handleCopyLink}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? t.linkCopied : t.copyLink}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
