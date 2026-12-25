/** Iconos SVG en línea (sin dependencias). Decorativos: el texto accesible va en el botón. */
type P = { size?: number };
const base = (size = 20) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
});

export const IconDollhouse = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M3 10.5 12 4l9 6.5" />
    <path d="M5 9.5V20h14V9.5" />
    <path d="M12 20v-6M5 14h14" />
  </svg>
);
export const IconWalk = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="13" cy="4.5" r="1.8" />
    <path d="m9 21 2.5-6.5L14 17v4M8.5 11l2.5-3.5 3 1.5 2 3" />
    <path d="M11 7.5 10 13" />
  </svg>
);
export const IconReset = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7" />
    <path d="M4 4v4.5h4.5" />
  </svg>
);
export const IconCeiling = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M3 7h18" />
    <path d="M5 7v12M19 7v12M3 19h18" />
    <path d="M9 4h6" />
  </svg>
);
export const IconWalls = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M4 20V8l8-4 8 4v12" />
    <path d="M4 14h16" strokeDasharray="2 2" />
  </svg>
);
export const IconSofa = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" />
    <path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z" />
    <path d="M6 17v2M18 17v2" />
  </svg>
);
export const IconIsolate = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="7" y="7" width="10" height="10" rx="1.5" />
    <path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3" />
  </svg>
);
export const IconSun = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </svg>
);
export const IconSunset = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M7 16a5 5 0 0 1 10 0" />
    <path d="M3 16h18M6 20h12M12 4v3M4.9 8.9l1.6 1.6M19.1 8.9l-1.6 1.6" />
  </svg>
);
export const IconMoon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </svg>
);
export const IconMenu = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </svg>
);
export const IconHelp = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4" />
    <path d="M12 17h.01" />
  </svg>
);
export const IconPalette = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.6-.8 1.3-1.7-.4-1.1.2-2.3 1.4-2.3H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z" />
    <circle cx="7.5" cy="11" r="1" />
    <circle cx="10" cy="7" r="1" />
    <circle cx="15" cy="7.5" r="1" />
  </svg>
);
export const IconSettings = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </svg>
);
export const IconClose = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconRooms = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="3" y="4" width="18" height="16" rx="1.5" />
    <path d="M11 4v9H3M11 13v7M15 13h6" />
  </svg>
);
