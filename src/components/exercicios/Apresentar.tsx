// Apresentação de frase e cartões de vocabulário (sem nota; entram nas revisões).
import { useState } from 'react';
import type { ExApresentacao, ExVocabulario } from '../../../shared/pacote.mjs';
import { Ouvir } from '../Ouvir';
import { Pronunciar } from '../Pronunciar';
import { Texto } from '../Texto';
import { TextoFalado } from '../TextoFalado';
import { resultado, type PropsExercicio } from './tipos';

export function ExApresentacaoView({ ex, idioma, origem, onConcluir }: PropsExercicio<ExApresentacao>) {
  const [praticar, setPraticar] = useState(false);
  return (
    <div className="exercicio">
      <div className="ex-rotulo">Nova frase</div>
      <div className="cartao-frase">
        <p className="frase-grande" lang={idioma}>
          <TextoFalado texto={ex.texto} idioma={idioma} />
        </p>
        <Ouvir texto={ex.texto} idioma={idioma} auto />
        <p className="traducao">{ex.traducao}</p>
        {ex.nota && <Texto texto={ex.nota} className="small muted" />}
      </div>
      {praticar ? (
        <Pronunciar texto={ex.texto} idioma={idioma} origem={origem} />
      ) : (
        <button type="button" className="link" onClick={() => setPraticar(true)}>
          Treinar a pronúncia desta frase
        </button>
      )}
      <div className="ex-acoes">
        <button type="button" className="btn btn-primario" onClick={() => onConcluir(resultado(ex, { pergunta: ex.texto, resposta: '', esperado: ex.traducao }))}>
          Continuar
        </button>
      </div>
    </div>
  );
}

export function ExVocabularioView({ ex, idioma, onConcluir }: PropsExercicio<ExVocabulario>) {
  return (
    <div className="exercicio">
      <div className="ex-rotulo">Vocabulário</div>
      <p className="muted small">Ouça cada palavra e repita em voz alta. Elas vão para as suas revisões diárias.</p>
      <div className="vocab-lista">
        {ex.itens.map((it, i) => (
          <div key={i} className="vocab-item">
            <Ouvir texto={it.termo} idioma={idioma} />
            <div>
              <div className="vocab-termo" lang={idioma}>
                <TextoFalado texto={it.termo} idioma={idioma} />
              </div>
              <div className="vocab-trad">{it.traducao}</div>
              {it.exemplo && (
                <div className="vocab-ex">
                  <span lang={idioma}>
                    <TextoFalado texto={it.exemplo} idioma={idioma} />
                  </span>
                  {it.exemploTraducao && <span className="muted"> · {it.exemploTraducao}</span>}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="ex-acoes">
        <button type="button" className="btn btn-primario" onClick={() => onConcluir(resultado(ex, { pergunta: `${ex.itens.length} palavras`, resposta: '', esperado: '' }))}>
          Continuar
        </button>
      </div>
    </div>
  );
}
