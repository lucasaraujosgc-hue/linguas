// Texto em que cada palavra pode ser tocada para ouvir só ela. O botão de ouvir a frase inteira continua ao lado.
import { Fragment, useMemo, useState } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { pedacos } from '../lib/idiomaTexto';
import { falar, ttsDisponivel } from '../lib/tts';

export function TextoFalado({
  texto,
  idioma,
  detectar = false,
  classePalavra,
}: {
  texto: string;
  idioma: Idioma;
  /** o texto pode estar em português: só ficam tocáveis os trechos que parecem do idioma estudado */
  detectar?: boolean;
  /** classe extra de cada palavra (ex.: cor de acerto/erro na pronúncia) */
  classePalavra?: (palavra: string, indice: number) => string | undefined;
}) {
  const [ativa, setAtiva] = useState<number | null>(null);
  const partes = useMemo(() => pedacos(texto, idioma, detectar), [texto, idioma, detectar]);
  // pontuação colada à palavra ("How, you?", (dove) fica no mesmo grupo, para a linha não quebrar entre elas
  const { antes, depois, soltos } = useMemo(() => {
    const antes = partes.map(() => '');
    const depois = partes.map(() => '');
    const soltos = partes.map((p) => (p.palavra ? '' : p.texto));
    partes.forEach((p, i) => {
      if (p.palavra) return;
      let t = p.texto;
      if (i > 0 && partes[i - 1].palavra) {
        const m = t.match(/^\S+/);
        if (m) {
          depois[i - 1] = m[0];
          t = t.slice(m[0].length);
        }
      }
      if (i < partes.length - 1 && partes[i + 1].palavra && t) {
        const m = t.match(/\S+$/);
        if (m) {
          antes[i + 1] = m[0];
          t = t.slice(0, t.length - m[0].length);
        }
      }
      soltos[i] = t;
    });
    return { antes, depois, soltos };
  }, [partes]);
  if (!ttsDisponivel()) return <>{texto}</>;
  let n = -1;
  return (
    <>
      {partes.map((p, i) => {
        if (!p.palavra) return soltos[i] ? <Fragment key={i}>{soltos[i]}</Fragment> : null;
        n++;
        const extra = classePalavra?.(p.texto, n);
        return (
          <span key={i} className="palavra-grupo">
            {antes[i]}
            <button
              type="button"
              lang={idioma}
              className={'palavra' + (extra ? ` ${extra}` : '') + (ativa === i ? ' falando' : '')}
              aria-label={`Ouvir: ${p.texto}`}
              onClick={(e) => {
                e.stopPropagation();
                setAtiva(i);
                falar(p.texto, idioma, { aoTerminar: () => setAtiva((a) => (a === i ? null : a)) });
              }}
            >
              {p.texto}
            </button>
            {depois[i]}
          </span>
        );
      })}
    </>
  );
}

/** Uma palavra solta que fala ao ser tocada (ex.: as palavras do resultado da pronúncia). */
export function PalavraFalada({ palavra, idioma, className, title }: { palavra: string; idioma: Idioma; className?: string; title?: string }) {
  const [falando, setFalando] = useState(false);
  if (!ttsDisponivel()) return <span className={className} title={title}>{palavra}</span>;
  return (
    <button
      type="button"
      lang={idioma}
      title={title}
      className={'palavra' + (className ? ` ${className}` : '') + (falando ? ' falando' : '')}
      aria-label={`Ouvir: ${palavra}`}
      onClick={(e) => {
        e.stopPropagation();
        setFalando(true);
        falar(palavra, idioma, { aoTerminar: () => setFalando(false) });
      }}
    >
      {palavra}
    </button>
  );
}
