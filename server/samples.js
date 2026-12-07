const fs = require('fs');
const path = require('path');

const SAMPLES_DIR = path.join(__dirname, 'public', 'samples');

const SAMPLE_CARDS = [
  {
    file: 'samsung-a16.svg',
    title: 'Samsung A16 5G',
    subtitle: '128 GB / 4 GB · About Phone',
    badge: 'Super Phone Market',
    accent: '#0ea5e9',
    bg1: '#0f172a',
    bg2: '#1e293b',
    screenLines: ['Galaxy A16 5G', 'SM-A166B/DS', '128 GB · 4 GB RAM', 'Display: Original', '27,500 ብር']
  },
  {
    file: 'samsung-a16-back.svg',
    title: 'Samsung A16 5G · Back',
    subtitle: 'Triple Camera · Clean Frame',
    badge: 'Super Phone Market',
    accent: '#38bdf8',
    bg1: '#111827',
    bg2: '#1e3a5f',
    screenLines: ['Blue Black Finish', 'Triple 50MP Camera', 'No Scratches', 'Adama Inspected']
  },
  {
    file: 'galaxy-s10-5g.svg',
    title: 'Galaxy S10 5G',
    subtitle: '256 GB / 8 GB · About Phone',
    badge: 'Super Phone Market',
    accent: '#8b5cf6',
    bg1: '#1e1b4b',
    bg2: '#312e81',
    screenLines: ['Galaxy S10 5G', 'SM-G977B', '256 GB · 8 GB RAM', 'IMEI Verified', '24,000 ብር']
  },
  {
    file: 'galaxy-s10-back.svg',
    title: 'Galaxy S10 5G · Back',
    subtitle: 'Crown Silver Prism · Quad Cam',
    badge: 'Super Phone Market',
    accent: '#a78bfa',
    bg1: '#2e1065',
    bg2: '#4c1d95',
    screenLines: ['Crown Silver Prism', '6.7" Dynamic AMOLED', '4500mAh Battery', 'Original Glass']
  },
  {
    file: 'iphone-13.svg',
    title: 'iPhone 13',
    subtitle: '128 GB · Midnight · Unlocked',
    badge: 'Super Phone Market',
    accent: '#10b981',
    bg1: '#064e3b',
    bg2: '#0f172a',
    screenLines: ['iPhone 13 · 128 GB', 'Battery Health: 88%', 'Face ID & True Tone OK', 'Box + Cable Included', '54,000 ብር']
  },
  {
    file: 'iphone-13-back.svg',
    title: 'iPhone 13 · Back',
    subtitle: 'Midnight Glass · Dual 12MP',
    badge: 'Super Phone Market',
    accent: '#34d399',
    bg1: '#022c22',
    bg2: '#0f172a',
    screenLines: ['Midnight Finish', 'Diagonal Dual Camera', 'Box & Original Cable', 'Adama Inspected']
  },
  {
    file: 'redmi-note-13.svg',
    title: 'Redmi Note 13 Pro',
    subtitle: '256 GB / 8 GB · Aurora Purple',
    badge: 'Super Phone Market',
    accent: '#ec4899',
    bg1: '#500724',
    bg2: '#1e1b4b',
    screenLines: ['Redmi Note 13 Pro', '200MP OIS Camera', '120Hz AMOLED', '67W Charger Included', '31,500 ብር']
  },
  {
    file: 'redmi-note-13-back.svg',
    title: 'Redmi Note 13 Pro · Back',
    subtitle: 'Aurora Purple · 200MP Lens',
    badge: 'Super Phone Market',
    accent: '#f472b6',
    bg1: '#3b0764',
    bg2: '#1e1b4b',
    screenLines: ['Used 2 Months Only', '200MP OIS Triple Cam', '67W Turbo Charger', 'Like New Condition']
  },
  {
    file: 'tecno-camon-30.svg',
    title: 'Tecno Camon 30',
    subtitle: '256 GB / 8 GB · Uyuni White',
    badge: 'Super Phone Market',
    accent: '#f59e0b',
    bg1: '#1f2937',
    bg2: '#374151',
    screenLines: ['Tecno Camon 30', '256 GB · 8 GB RAM', 'Original AMOLED', 'Full Box · Dual SIM', '22,800 ብር']
  },
  {
    file: 'tecno-camon-30-back.svg',
    title: 'Tecno Camon 30 · Back',
    subtitle: 'Uyuni Salt White · Camera Ring',
    badge: 'Super Phone Market',
    accent: '#fbbf24',
    bg1: '#111827',
    bg2: '#374151',
    screenLines: ['Uyuni Salt White', '50MP OIS Main Cam', 'Full Box Included', 'Adama Ready']
  },
  {
    file: 'pixel-7.svg',
    title: 'Google Pixel 7',
    subtitle: '128 GB / 8 GB · Obsidian',
    badge: 'Super Phone Market',
    accent: '#6366f1',
    bg1: '#09090b',
    bg2: '#27272a',
    screenLines: ['Google Pixel 7', 'Tensor G2 · 128 GB', 'Factory Unlocked', 'Clean Camera Bar', '35,000 ብር']
  },
  {
    file: 'pixel-7-back.svg',
    title: 'Google Pixel 7 · Back',
    subtitle: 'Obsidian · Aluminum Visor',
    badge: 'Super Phone Market',
    accent: '#818cf8',
    bg1: '#18181b',
    bg2: '#27272a',
    screenLines: ['Obsidian Glass Back', '50MP Dual Pixel Cam', 'Factory Unlocked', 'Clean Frame']
  },
  {
    file: 'samsung-a54.svg',
    title: 'Samsung A54 5G',
    subtitle: '128 GB / 8 GB · Seller Upload',
    badge: 'Seller Submission',
    accent: '#22c55e',
    bg1: '#052e16',
    bg2: '#14532d',
    screenLines: ['Galaxy A54 5G', 'Awesome Lime', '128 GB · 8 GB RAM', 'Box Included', 'Asking: 33,500 ብር']
  },
  {
    file: 'samsung-a54-back.svg',
    title: 'Samsung A54 5G · Back',
    subtitle: 'Awesome Lime · Triple Cam',
    badge: 'Seller Submission',
    accent: '#4ade80',
    bg1: '#064e3b',
    bg2: '#14532d',
    screenLines: ['Awesome Lime Glass', 'Original Display', 'Box Included', 'Adama (Dembela)']
  }
];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPhoneSvg(card) {
  const linesSvg = card.screenLines
    .map((line, i) => {
      const y = 210 + i * 32;
      const isLast = i === card.screenLines.length - 1;
      return `<text x="200" y="${y}" text-anchor="middle" fill="${isLast ? card.accent : '#e2e8f0'}" font-family="system-ui, -apple-system, sans-serif" font-size="${isLast ? '18' : '14'}" font-weight="${isLast ? '700' : '500'}">${escapeXml(line)}</text>`;
    })
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 460" width="400" height="460">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${card.bg1}"/>
      <stop offset="100%" stop-color="${card.bg2}"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="400" height="460" fill="url(#bg)"/>
  <circle cx="340" cy="70" r="90" fill="${card.accent}" opacity="0.14"/>
  <circle cx="60" cy="400" r="110" fill="${card.accent}" opacity="0.10"/>

  <!-- Watermark header like @SuperPhoneMarket -->
  <rect x="20" y="18" width="168" height="28" rx="14" fill="rgba(15,23,42,0.72)" stroke="${card.accent}" stroke-opacity="0.5"/>
  <text x="104" y="36" text-anchor="middle" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="700">${escapeXml(card.badge)}</text>

  <!-- Phone Frame -->
  <rect x="92" y="64" width="216" height="356" rx="30" fill="#020617" stroke="#475569" stroke-width="3"/>
  <rect x="102" y="76" width="196" height="332" rx="22" fill="url(#glass)"/>
  <!-- Camera punch / notch -->
  <circle cx="200" cy="92" r="5" fill="#020617" stroke="#334155" stroke-width="1.5"/>

  <!-- Screen header -->
  <rect x="122" y="116" width="156" height="46" rx="12" fill="${card.accent}" fill-opacity="0.16" stroke="${card.accent}" stroke-opacity="0.45"/>
  <text x="200" y="138" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="700">${escapeXml(card.title)}</text>
  <text x="200" y="155" text-anchor="middle" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="10.5">${escapeXml(card.subtitle)}</text>

  <!-- Screen Info Lines -->
  <g>
    ${linesSvg}
  </g>

  <!-- Bottom home indicator -->
  <rect x="165" y="392" width="70" height="4" rx="2" fill="#475569"/>
</svg>`;
}

function ensureSampleImages() {
  if (!fs.existsSync(SAMPLES_DIR)) {
    fs.mkdirSync(SAMPLES_DIR, { recursive: true });
  }
  for (const card of SAMPLE_CARDS) {
    const outPath = path.join(SAMPLES_DIR, card.file);
    if (!fs.existsSync(outPath)) {
      fs.writeFileSync(outPath, buildPhoneSvg(card), 'utf8');
    }
  }
}

module.exports = { ensureSampleImages };
