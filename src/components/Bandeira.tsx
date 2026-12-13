// Bandeiras dos cursos: Itália para o italiano; Estados Unidos ou Reino Unido para o inglês, conforme o sotaque escolhido.
import { useId } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { useAjustes } from '../lib/store';

function Italia() {
  return (
    <>
      <rect width="30" height="22" fill="#fff" />
      <rect width="10" height="22" fill="#009246" />
      <rect x="20" width="10" height="22" fill="#ce2b37" />
    </>
  );
}

function ReinoUnido({ id }: { id: string }) {
  // construção oficial da Union Jack (60x30), recortada no centro para 30x22
  return (
    <g transform="translate(-15 -4)">
      <clipPath id={`${id}-t`}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}-t)`} stroke="#c8102e" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#c8102e" strokeWidth="6" />
    </g>
  );
}

function EstadosUnidos() {
  const faixa = 22 / 13;
  return (
    <>
      <rect width="30" height="22" fill="#fff" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={i * 2 * faixa} width="30" height={faixa} fill="#b22234" />
      ))}
      <rect width="13" height={faixa * 7} fill="#3c3b6e" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={1.9 + (i % 4) * 3.1 + (Math.floor(i / 4) % 2) * 0.8} cy={2 + Math.floor(i / 4) * 3.5} r="0.75" fill="#fff" />
      ))}
    </>
  );
}

/** Bandeira em retângulo arredondado. `largura` em px (a altura segue a proporção 30:22). */
export function Bandeira({ idioma, largura = 30, className }: { idioma: Idioma; largura?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const sotaque = useAjustes().sotaqueEn;
  const nome = idioma === 'it' ? 'Itália' : sotaque === 'en-GB' ? 'Reino Unido' : 'Estados Unidos';
  return (
    <svg className={'bandeira' + (className ? ` ${className}` : '')} viewBox="0 0 30 22" width={largura} height={(largura * 22) / 30} role="img" aria-label={`Bandeira: ${nome}`}>
      <clipPath id={`${id}-r`}>
        <rect width="30" height="22" rx="5" />
      </clipPath>
      <g clipPath={`url(#${id}-r)`}>{idioma === 'it' ? <Italia /> : sotaque === 'en-GB' ? <ReinoUnido id={id} /> : <EstadosUnidos />}</g>
      <rect x="0.6" y="0.6" width="28.8" height="20.8" rx="4.6" fill="none" stroke="rgba(0,0,0,.14)" strokeWidth="1.2" />
    </svg>
  );
}
