// Peças pequenas de interface usadas em várias telas.
import type { ReactNode } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { mudarAjustes, useAjustes } from '../lib/store';
import { NOME_IDIOMA } from '../lib/util';
import { Bandeira } from './Bandeira';

/** Alterna o idioma ativo (inglês / italiano). */
export function SeletorIdioma() {
  const aj = useAjustes();
  return (
    <div className="seletor-idioma" role="tablist" aria-label="Idioma">
      {(['en', 'it'] as Idioma[]).map((i) => (
        <button key={i} type="button" role="tab" aria-selected={aj.idiomaAtivo === i} className={`idioma-${i}` + (aj.idiomaAtivo === i ? ' ativo' : '')} onClick={() => mudarAjustes({ idiomaAtivo: i })}>
          <Bandeira idioma={i} largura={24} />
          {NOME_IDIOMA[i]}
        </button>
      ))}
    </div>
  );
}

export const useIdioma = () => useAjustes().idiomaAtivo;

export function Barra({ valor, cor, fino }: { valor: number; cor?: string; fino?: boolean }) {
  return (
    <div className={'barra' + (fino ? ' fina' : '')} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(valor * 100)}>
      <i style={{ width: `${Math.max(0, Math.min(1, valor)) * 100}%`, background: cor }} />
    </div>
  );
}

export function Titulo({ children, direita, sub }: { children: ReactNode; direita?: ReactNode; sub?: ReactNode }) {
  return (
    <header className="titulo-pagina">
      <div>
        <h1>{children}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {direita}
    </header>
  );
}

export function Vazio({ children }: { children: ReactNode }) {
  return <div className="vazio">{children}</div>;
}

export function Selo({ children, cor }: { children: ReactNode; cor?: string }) {
  return (
    <span className="selo" style={cor ? { background: cor } : undefined}>
      {children}
    </span>
  );
}

export const COR_IDIOMA: Record<Idioma, string> = { en: 'var(--en)', it: 'var(--it)' };
