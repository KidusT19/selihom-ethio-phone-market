import { Bell, Languages, Store } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Header({
  t,
  lang,
  onToggleLang,
  view,
  onNavigate,
  unreadCount = 0,
  onOpenNotifications
}) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('market')}
        >
          <BrandLogo size={46} />
          <span className="brand-text-group">
            <span className="brand-title">
              Super Phone <span className="brand-title-accent">Market</span>
            </span>
            <span className="brand-sub">
              <span className="brand-live-dot" aria-hidden="true" />
              {t.channelTag}
            </span>
          </span>
        </button>

        <nav className="header-nav" aria-label="Primary">
          <button
            type="button"
            className="nav-pill"
            aria-current={view === 'market' ? 'page' : undefined}
            onClick={() => onNavigate('market')}
          >
            <Store size={16} />
            {t.navMarket}
          </button>

          <button
            type="button"
            className="notif-btn"
            aria-label={t.notifications}
            title={t.notifications}
            onClick={onOpenNotifications}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          <button
            type="button"
            className="lang-toggle"
            onClick={onToggleLang}
            aria-label="Switch language"
          >
            <Languages size={15} />
            {lang === 'en' ? 'አማርኛ' : 'EN'}
          </button>
        </nav>
      </div>
    </header>
  );
}
