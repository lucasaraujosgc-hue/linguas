// O mascote do app: um balão de fala com rosto. Desenho original; a cor vem de `color` (currentColor).
import type { CSSProperties } from 'react';

export type Pose = 'oi' | 'festa' | 'fones' | 'pensa';

const TINTA = '#1c2540';

export function Mascote({ pose = 'oi', largura = 110, cor, className, style }: { pose?: Pose; largura?: number; cor?: string; className?: string; style?: CSSProperties }) {
  const bracoE = pose === 'festa' ? 'M24 54 Q8 42 10 24' : 'M22 64 Q8 72 11 86';
  const bracoD = pose === 'festa' ? 'M96 54 Q112 42 110 24' : pose === 'oi' ? 'M98 58 Q114 46 111 28' : 'M98 64 Q112 72 109 86';
  const olhoY = pose === 'pensa' ? 47 : 53;
  const olhoX = pose === 'pensa' ? 2.5 : 1.5;
  return (
    <svg
      className={'mascote' + (className ? ` ${className}` : '')}
      viewBox="0 0 120 124"
      width={largura}
      height={(largura * 124) / 120}
      aria-hidden
      style={{ color: cor, ...style }}
    >
      {/* braços (atrás do corpo) */}
      <g stroke="currentColor" strokeWidth="11" strokeLinecap="round" fill="none">
        <path d={bracoE} />
        <path d={bracoD} />
      </g>
      <g stroke="#000" strokeOpacity=".16" strokeWidth="11" strokeLinecap="round" fill="none">
        <path d={bracoE} />
        <path d={bracoD} />
      </g>

      {/* sombra do corpo (efeito 3D) */}
      <g transform="translate(0 6)">
        <rect x="14" y="14" width="92" height="78" rx="32" fill="currentColor" />
        <path d="M36 84 L27 110 L60 90 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
        <rect x="14" y="14" width="92" height="78" rx="32" fill="#000" fillOpacity=".2" />
        <path d="M36 84 L27 110 L60 90 Z" fill="#000" fillOpacity=".2" stroke="#000" strokeOpacity=".2" strokeWidth="6" strokeLinejoin="round" />
      </g>

      {/* corpo: balão de fala */}
      <path d="M58 15 q-7 -9 3 -12" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" fill="none" />
      <rect x="14" y="14" width="92" height="78" rx="32" fill="currentColor" />
      <path d="M36 84 L27 110 L60 90 Z" fill="currentColor" stroke="currentColor" strokeWidth="6" strokeLinejoin="round" />
      <ellipse cx="42" cy="30" rx="17" ry="7.5" fill="#fff" fillOpacity=".24" transform="rotate(-16 42 30)" />

      {/* rosto */}
      {pose === 'festa' ? (
        <g stroke={TINTA} strokeWidth="4.5" strokeLinecap="round" fill="none">
          <path d="M35 53 Q44 43 53 53" />
          <path d="M67 53 Q76 43 85 53" />
        </g>
      ) : (
        <g>
          <ellipse cx="44" cy="51" rx="11" ry="12.5" fill="#fff" />
          <ellipse cx="76" cy="51" rx="11" ry="12.5" fill="#fff" />
          <circle cx={44 + olhoX} cy={olhoY} r="6.3" fill={TINTA} />
          <circle cx={76 + olhoX} cy={olhoY} r="6.3" fill={TINTA} />
          <circle cx={46.5 + olhoX} cy={olhoY - 3} r="2.2" fill="#fff" />
          <circle cx={78.5 + olhoX} cy={olhoY - 3} r="2.2" fill="#fff" />
        </g>
      )}
      <ellipse cx="29" cy="67" rx="7" ry="4.5" fill="#ff8fa3" fillOpacity=".85" />
      <ellipse cx="91" cy="67" rx="7" ry="4.5" fill="#ff8fa3" fillOpacity=".85" />
      {pose === 'festa' ? (
        <g>
          <path d="M48 66 Q60 86 72 66 Z" fill={TINTA} stroke={TINTA} strokeWidth="3" strokeLinejoin="round" />
          <path d="M54 74 Q60 70 66 74 Q60 80 54 74 Z" fill="#ff6b81" />
        </g>
      ) : pose === 'pensa' ? (
        <path d="M53 69 Q60 74 68 67" stroke={TINTA} strokeWidth="4.2" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M51 67 Q60 77 69 67" stroke={TINTA} strokeWidth="4.2" strokeLinecap="round" fill="none" />
      )}

      {/* acessórios */}
      {pose === 'fones' && (
        <g>
          <path d="M17 52 C15 4, 105 4, 103 52" stroke={TINTA} strokeWidth="7" strokeLinecap="round" fill="none" />
          <rect x="5" y="40" width="17" height="27" rx="8" fill={TINTA} />
          <rect x="98" y="40" width="17" height="27" rx="8" fill={TINTA} />
          <rect x="9" y="45" width="5" height="12" rx="2.5" fill="#fff" fillOpacity=".25" />
        </g>
      )}
      {pose === 'pensa' && (
        <g fill="currentColor">
          <circle cx="104" cy="12" r="4" />
          <circle cx="113" cy="4" r="2.6" />
        </g>
      )}
      {pose === 'festa' && (
        <g>
          <rect x="4" y="6" width="7" height="11" rx="2" fill="#ffb81f" transform="rotate(-24 7 11)" />
          <rect x="106" y="4" width="7" height="11" rx="2" fill="#ff6b8b" transform="rotate(28 109 9)" />
          <circle cx="24" cy="6" r="3.5" fill="#4cc3ff" />
          <circle cx="94" cy="10" r="3" fill="#7b5cf7" />
          <rect x="60" y="0" width="6" height="9" rx="2" fill="#2fd27a" transform="rotate(14 63 4)" />
        </g>
      )}
    </svg>
  );
}
