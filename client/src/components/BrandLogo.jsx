export default function BrandLogo({ size = 46 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className="brand-logo-svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="spmBgInline" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1d4ed8" />
          <stop offset="55%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
        <linearGradient id="spmScreenInline" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#spmBgInline)" />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.25"
        strokeWidth="1.5"
      />

      <path
        d="M13 21a10 10 0 0 1 8-8"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      <path
        d="M16.5 22.5a6 6 0 0 1 5-5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.95"
      />

      <rect x="20" y="12" width="24" height="40" rx="5.5" fill="#0f172a" />
      <rect x="22.5" y="15" width="19" height="31" rx="3" fill="url(#spmScreenInline)" />
      <rect x="28.5" y="16.5" width="7" height="2" rx="1" fill="#0f172a" />

      <path
        d="M27 28h9m0 0-2.5-2.5M36 28l-2.5 2.5"
        fill="none"
        stroke="#2563eb"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M37 35h-9m0 0 2.5-2.5M28 35l2.5 2.5"
        fill="none"
        stroke="#059669"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle cx="47" cy="46" r="10" fill="#10b981" stroke="#ffffff" strokeWidth="2.4" />
      <path
        d="M43 46.2l2.6 2.6 5.2-5.4"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
