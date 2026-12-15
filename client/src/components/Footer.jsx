import { MapPin, PhoneCall, Send, ShieldCheck } from 'lucide-react';

export default function Footer({ t }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong className="footer-brand">{t.brandName}</strong>
          <p className="footer-note">
            <ShieldCheck size={14} style={{ display: 'inline', verticalAlign: '-2px', marginInlineEnd: 5 }} />
            {t.footerSafety}
          </p>
        </div>

        <div className="footer-links">
          <span>
            <MapPin size={14} /> Adama, Ethiopia
          </span>
          <a href="tel:0981898606">
            <PhoneCall size={14} /> 0981898606
          </a>
          <a href="https://t.me/SuperPhoneMarket" target="_blank" rel="noreferrer">
            <Send size={14} /> @SuperPhoneMarket
          </a>
          <a href="https://t.me/yikuneni_19_21" target="_blank" rel="noreferrer">
            <Send size={14} /> @yikuneni_19_21
          </a>
        </div>
      </div>
    </footer>
  );
}
