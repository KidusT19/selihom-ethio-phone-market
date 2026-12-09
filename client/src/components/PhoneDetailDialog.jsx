import { useEffect, useState } from 'react';
import { Calendar, Check, Copy, MapPin, PhoneCall, Send, ZoomIn, ZoomOut } from 'lucide-react';
import ModalDialog from './ModalDialog';
import { formatBirr, formatPostDate } from '../i18n';

export default function PhoneDetailDialog({ phone, onClose, t }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setZoomed(false);
    setCopied(false);
  }, [phone]);

  if (!phone) {
    return <ModalDialog open={false} onClose={onClose} title="" />;
  }

  const images = phone.images?.length ? phone.images : ['/samples/samsung-a16.svg'];
  const shareUrl = `${window.location.origin}/?phone=${encodeURIComponent(phone.id)}`;
  const tgUsername = (phone.contactTelegram || '@super_adama_admin').replace(/^@/, '');
  const telNumber = (phone.contactPhone || '0981898606').replace(/\s+/g, '');
  const msgText = encodeURIComponent(
    `Hello! I want to buy ${phone.model} (${phone.storage}/${phone.ram}) - ${formatBirr(phone.priceEtb)} Birr\n${shareUrl}`
  );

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
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--primary)' }}>
              {formatBirr(phone.priceEtb)} {t.birr}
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
            <div className="alert-banner alert-error" style={{ marginTop: 16 }}>
              {t.soldBanner}
            </div>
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
            </div>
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
