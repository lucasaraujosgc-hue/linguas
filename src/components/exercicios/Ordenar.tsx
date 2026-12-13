// Montar a frase tocando nas palavras embaralhadas.
import { useMemo, useState } from 'react';
import type { ExOrdenar } from '../../../shared/pacote.mjs';
import { normalizar } from '../../lib/normalizar';
import { embaralhar } from '../../lib/util';
import { Ouvir } from '../Ouvir';
import { Feedback } from './Feedback';
import { resultado, type PropsExercicio } from './tipos';

interface Peca {
  id: number;
  texto: string;
}

export function ExOrdenarView({ ex, idioma, modo, semente, onConcluir }: PropsExercicio<ExOrdenar>) {
  const pecas = useMemo<Peca[]>(() => {
    const palavras = [...ex.resposta.split(/\s+/).filter(Boolean), ...(ex.extras ?? [])].map((t, i) => ({ id: i, texto: t }));
    let e = embaralhar(palavras, semente + ex.id);
    // evita mostrar a frase já montada
    if (e.map((p) => p.texto).join(' ') === ex.resposta && e.length > 1) e = [...e.slice(1), e[0]];
    return e;
  }, [ex, semente]);
  const [montada, setMontada] = useState<number[]>([]);
  const [verificado, setVerificado] = useState(false);
  const frase = montada.map((id) => pecas.find((p) => p.id === id)!.texto).join(' ');
  const certo = normalizar(frase, idioma) === normalizar(ex.resposta, idioma);

  const fim = () => onConcluir(resultado(ex, { nota: certo ? 1 : 0, pergunta: `Montar: ${ex.traducao ?? ex.resposta}`, resposta: frase, esperado: ex.resposta }));

  return (
    <div className="exercicio">
      <div className="ex-rotulo">Monte a frase</div>
      {ex.traducao && <h2 className="ex-enunciado">{ex.traducao}</h2>}
      <div className={'frase-montada' + (verificado ? (certo ? ' certo' : ' errado') : '')} aria-live="polite">
        {montada.length === 0 && <span className="muted small">Toque nas palavras abaixo, na ordem certa.</span>}
        {montada.map((id) => (
          <button key={id} type="button" className="peca" disabled={verificado} onClick={() => setMontada((m) => m.filter((x) => x !== id))}>
            {pecas.find((p) => p.id === id)!.texto}
          </button>
        ))}
      </div>
      <div className="pecas">
        {pecas.map((p) => (
          <button key={p.id} type="button" className={'peca' + (montada.includes(p.id) ? ' usada' : '')} disabled={verificado || montada.includes(p.id)} onClick={() => setMontada((m) => [...m, p.id])}>
            {p.texto}
          </button>
        ))}
      </div>
      {!verificado && (
        <div className="ex-acoes">
          {montada.length > 0 && (
            <button type="button" className="btn btn-fantasma" onClick={() => setMontada([])}>
              Limpar
            </button>
          )}
          <button type="button" className="btn btn-primario" disabled={!montada.length} onClick={() => (modo === 'teste' ? fim() : setVerificado(true))}>
            {modo === 'teste' ? 'Confirmar' : 'Verificar'}
          </button>
        </div>
      )}
      {verificado && (
        <Feedback veredito={certo ? 'certo' : 'errado'} esperado={ex.resposta} explicacao={ex.explicacao} idioma={idioma} onContinuar={fim}>
          <Ouvir texto={ex.resposta} idioma={idioma} />
        </Feedback>
      )}
    </div>
  );
}
