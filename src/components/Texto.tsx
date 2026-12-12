// Mostra textos com um markdown mínimo: **negrito**, *itálico*, quebras de linha e listas com "- ".
// O conteúdo vem de pacotes importados, então nada é interpretado como HTML.
import { Fragment, type ReactNode } from 'react';

function inline(s: string, chave: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > ultimo) out.push(s.slice(ultimo, m.index));
    const t = m[0];
    out.push(t.startsWith('**') ? <strong key={`${chave}-${i++}`}>{t.slice(2, -2)}</strong> : <em key={`${chave}-${i++}`}>{t.slice(1, -1)}</em>);
    ultimo = m.index + t.length;
  }
  if (ultimo < s.length) out.push(s.slice(ultimo));
  return out;
}

export function Texto({ texto, className }: { texto: string; className?: string }) {
  const linhas = texto.split('\n');
  const blocos: ReactNode[] = [];
  let lista: string[] = [];
  const fecharLista = (k: number) => {
    if (!lista.length) return;
    blocos.push(
      <ul key={`ul-${k}`}>
        {lista.map((l, i) => (
          <li key={i}>{inline(l, `li-${k}-${i}`)}</li>
        ))}
      </ul>,
    );
    lista = [];
  };
  linhas.forEach((l, k) => {
    const t = l.trim();
    if (t.startsWith('- ')) {
      lista.push(t.slice(2));
      return;
    }
    fecharLista(k);
    if (t) blocos.push(<p key={`p-${k}`}>{inline(t, `p-${k}`)}</p>);
  });
  fecharLista(linhas.length);
  return <div className={'texto ' + (className ?? '')}>{blocos.map((b, i) => <Fragment key={i}>{b}</Fragment>)}</div>;
}
