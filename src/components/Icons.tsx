// Ícones de linha (24x24), desenhados para o app.
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = (p: P) => ({
  viewBox: '0 0 24 24',
  width: 24,
  height: 24,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...p,
});

export const IconInicio = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V20h5v-6h4v6h5V9.5" />
  </svg>
);
export const IconTrilha = (p: P) => (
  <svg {...base(p)}>
    <circle cx="6" cy="18" r="2.2" />
    <circle cx="18" cy="6" r="2.2" />
    <path d="M8 17.2c4-1.2 1.5-5.8 5-7s3.2-2 3.4-2.6" strokeDasharray="2.5 2.5" />
  </svg>
);
export const IconTeste = (p: P) => (
  <svg {...base(p)}>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V3h6v1" />
    <path d="m9 12 2 2 4-4" />
    <path d="M9 17h6" />
  </svg>
);
export const IconMic = (p: P) => (
  <svg {...base(p)}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
    <path d="M12 17.5V21" />
  </svg>
);
export const IconCartoes = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="7" width="13" height="13" rx="2" />
    <path d="M8 4h11a2 2 0 0 1 2 2v11" />
  </svg>
);
export const IconProgresso = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);
export const IconAjustes = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);
export const IconSom = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
);
export const IconCerto = (p: P) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const IconErrado = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconSeta = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const IconVoltar = (p: P) => (
  <svg {...base(p)}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);
export const IconEnviar = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 16V4M7 9l5-5 5 5" />
    <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
  </svg>
);
export const IconBaixar = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4v12M7 11l5 5 5-5" />
    <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
  </svg>
);
export const IconCopiar = (p: P) => (
  <svg {...base(p)}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a1 1 0 0 1 1-1h10" />
  </svg>
);
export const IconFogo = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 21c4 0 6.5-2.6 6.5-6.2 0-3.4-2.4-5.6-3.6-7.6-.6 1.8-1.6 2.8-2.7 3.2.2-2.6-.8-5.6-3.4-7.4.1 3.6-3.3 6.3-3.3 10.8C5.5 18.4 8 21 12 21z" />
  </svg>
);
export const IconLivro = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 5.5C6.5 4.5 9 4.6 12 6.5c3-1.9 5.5-2 8-1v13c-2.5-1-5-.9-8 1-3-1.9-5.5-2-8-1z" />
    <path d="M12 6.5v13" />
  </svg>
);
export const IconLixo = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
);
export const IconParar = (p: P) => (
  <svg {...base(p)}>
    <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />
  </svg>
);
export const IconProfessor = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
  </svg>
);

// ---------- ícones cheios (nós da trilha, barra do topo) ----------
const cheio = (p: P) => ({ viewBox: '0 0 24 24', width: 24, height: 24, fill: 'currentColor', 'aria-hidden': true, ...p });

export const IconEstrela = (p: P) => (
  <svg {...cheio(p)}>
    <path d="M12 2.8c.4 0 .8.2 1 .6l2.3 4.7 5.2.8c.9.1 1.3 1.3.6 1.9l-3.8 3.7.9 5.2c.2.9-.8 1.6-1.6 1.2L12 18.4l-4.6 2.5c-.8.4-1.8-.3-1.6-1.2l.9-5.2-3.8-3.7c-.7-.6-.3-1.8.6-1.9l5.2-.8L11 3.4c.2-.4.6-.6 1-.6z" />
  </svg>
);
export const IconCertoGrosso = (p: P) => (
  <svg {...base(p)} strokeWidth={3.4}>
    <path d="m5 12.8 4.4 4.4L19 7.6" />
  </svg>
);
export const IconTrofeu = (p: P) => (
  <svg {...cheio(p)}>
    <path d="M7 3h10a1 1 0 0 1 1 1v1h2a1 1 0 0 1 1 1v1.5a4.5 4.5 0 0 1-4.1 4.5A6 6 0 0 1 13 15.9V18h3a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-1a1 1 0 0 1 1-1h3v-2.1A6 6 0 0 1 7.1 12 4.5 4.5 0 0 1 3 7.5V6a1 1 0 0 1 1-1h2V4a1 1 0 0 1 1-1zm11 4v2.7c.8-.4 1.3-1.2 1.4-2.1V7H18zM6 7H4.6v.6c.1.9.6 1.7 1.4 2.1V7z" />
  </svg>
);
export const IconFone = (p: P) => (
  <svg {...cheio(p)}>
    <path d="M12 3a9 9 0 0 0-9 9v5.5A2.5 2.5 0 0 0 5.5 20H7a1 1 0 0 0 1-1v-5.5a1 1 0 0 0-1-1H5V12a7 7 0 0 1 14 0v.5h-2a1 1 0 0 0-1 1V19a1 1 0 0 0 1 1h1.5a2.5 2.5 0 0 0 2.5-2.5V12a9 9 0 0 0-9-9z" />
  </svg>
);
export const IconMicCheio = (p: P) => (
  <svg {...cheio(p)}>
    <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
    <path d="M5.5 10.5a1 1 0 0 1 2 0 4.5 4.5 0 0 0 9 0 1 1 0 1 1 2 0 6.5 6.5 0 0 1-5.5 6.4V20h2.2a1 1 0 1 1 0 2H8.8a1 1 0 1 1 0-2H11v-3.1a6.5 6.5 0 0 1-5.5-6.4z" />
  </svg>
);
export const IconLivroCheio = (p: P) => (
  <svg {...cheio(p)}>
    <path d="M3 5.2c0-.6.4-1.1 1-1.3 2.6-.8 5.2-.6 7 .9v14.6c-1.9-1.3-4.3-1.5-6.9-.8A.9.9 0 0 1 3 17.8z" />
    <path d="M21 5.2c0-.6-.4-1.1-1-1.3-2.6-.8-5.2-.6-7 .9v14.6c1.9-1.3 4.3-1.5 6.9-.8.5.2 1.1-.2 1.1-.8z" />
  </svg>
);
export const IconLapis = (p: P) => (
  <svg {...cheio(p)}>
    <path d="M15.6 3.6a2.4 2.4 0 0 1 3.4 0l1.4 1.4a2.4 2.4 0 0 1 0 3.4L9.2 19.6a1 1 0 0 1-.5.3l-4.6 1.1a.9.9 0 0 1-1.1-1.1l1.1-4.6a1 1 0 0 1 .3-.5z" />
  </svg>
);
export const IconChama = (p: P) => (
  <svg {...cheio(p)}>
    <path d="M12.6 2.3c.3-.3.8-.3 1.1 0 2.4 2.1 6.3 6.3 6.3 11.1A7.6 7.6 0 0 1 12.4 21 7.4 7.4 0 0 1 4 13.6c0-2.4 1-4.4 2.2-5.8.3-.4.9-.3 1.1.1.4 1 1 1.9 1.9 2.4.2-3 1.5-5.8 3.4-8z" />
    <path d="M12.3 12.2c-.2-.2-.6-.2-.8 0-1.2 1.2-2.5 2.8-2.5 4.4a3.2 3.2 0 0 0 6.4.1c0-1.7-1.6-3.4-3.1-4.5z" fill="#fff" fillOpacity=".55" />
  </svg>
);
export const IconCartoesCheio = (p: P) => (
  <svg {...cheio(p)}>
    <rect x="3" y="7" width="13" height="14" rx="2.6" />
    <path d="M8 3.2h10.4A2.6 2.6 0 0 1 21 5.8v10.6c0 .6-.5 1-1 1s-1-.4-1-1V5.8c0-.3-.3-.6-.6-.6H8a1 1 0 1 1 0-2z" />
  </svg>
);
export const IconSetaBaixo = (p: P) => (
  <svg {...base(p)} strokeWidth={2.6}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
