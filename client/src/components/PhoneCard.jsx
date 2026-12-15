import { Calendar, Heart } from 'lucide-react';
import { formatBirr, formatPostDate } from '../i18n';

export default function PhoneCard({ phone, t, isSaved, onToggleSave, onInspect }) {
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

  const photo1 = phone.images?.[0] || '/samples/samsung-a16.svg';
  const photo2 = phone.images?.[1] || '/samples/samsung-a16-back.svg';
  const hasPriceDrop =
    phone.previousPriceEtb && phone.previousPriceEtb > phone.priceEtb && phone.status !== 'sold';

  return (
    <article className={`phone-card ${phone.status === 'sold' ? 'is-sold' : ''}`}>
      <div className="card-media">
        <button
          type="button"
          className="card-media-btn card-media-dual"
          onClick={() => onInspect(phone)}
          aria-label={phone.model}
        >
          <img src={photo1} alt={`${phone.model} photo 1`} loading="lazy" />
          <img src={photo2} alt={`${phone.model} photo 2`} loading="lazy" />
        </button>

        <span className={`status-badge ${statusClass}`}>{statusLabel}</span>

        {hasPriceDrop && <span className="price-drop-badge">{t.priceDrop}</span>}

        <button
          type="button"
          className="save-btn"
          aria-pressed={Boolean(isSaved)}
          aria-label={isSaved ? `Unsave ${phone.model}` : `Save ${phone.model}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave?.(phone.id);
          }}
        >
          <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="card-body">
        <h2 className="card-title">{phone.model}</h2>
        <p className="card-specs">
          {phone.storage} / {phone.ram} · {phone.conditionSummary}
        </p>
        {phone.description && <p className="card-desc">{phone.description}</p>}
        <div className="card-price-row">
          <span className="card-price">
            {formatBirr(phone.priceEtb)} {t.birr}
          </span>
          {hasPriceDrop && (
            <span className="card-old-price">
              {formatBirr(phone.previousPriceEtb)} {t.birr}
            </span>
          )}
        </div>
        {phone.createdAt && (
          <p className="card-date">
            <Calendar size={13} />
            {t.postedOn}: {formatPostDate(phone.createdAt, true)}
          </p>
        )}
      </div>

      <div className="card-footer">
        <button
          type="button"
          className={`btn btn-sm ${phone.status === 'sold' ? 'btn-outline' : 'btn-primary'}`}
          onClick={() => onInspect(phone)}
        >
          {t.viewDetails}
        </button>
      </div>
    </article>
  );
}
