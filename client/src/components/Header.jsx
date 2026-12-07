import { Languages, PlusCircle, Smartphone, Store } from 'lucide-react';

export default function Header({ t, lang, onToggleLang, view, onNavigate }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('market')}
        >
          <span className="brand-mark" aria-hidden="true">
            <Smartphone size={20} />
          </span>
          <span>
            <span className="brand-title">{t.brandName}</span>
            <span className="brand-sub">{t.channelTag}</span>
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
            className="nav-pill nav-sell"
            aria-current={view === 'sell' ? 'page' : undefined}
            onClick={() => onNavigate('sell')}
          >
            <PlusCircle size={16} />
            {t.navSell}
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
