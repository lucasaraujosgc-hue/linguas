// Exercício de pronúncia: ouvir a frase, gravar e receber a nota (vale a melhor gravação).
import { useState } from 'react';
import type { ExPronuncia } from '../../../shared/pacote.mjs';
import { useStatusServidor } from '../../lib/api';
import { notaExercicio, type ResultadoPronuncia } from '../../lib/pronuncia';
import { Ouvir } from '../Ouvir';
import { TextoFalado } from '../TextoFalado';
import { metodoPronuncia, Pronunciar } from '../Pronunciar';
import { resultado, type PropsExercicio } from './tipos';

export function ExPronunciaView({ ex, idioma, modo, origem, onConcluir }: PropsExercicio<ExPronuncia>) {
  const st = useStatusServidor();
  const [melhor, setMelhor] = useState<ResultadoPronuncia | null>(null);
  const [tentativas, setTentativas] = useState(0);
  const indisponivel = metodoPronuncia(st) === 'nenhum';

  const registrar = (r: ResultadoPronuncia) => {
    setTentativas((t) => t + 1);
    setMelhor((m) => {
      if (!m) return r;
      const pontos = (x: ResultadoPronuncia) => (x.confiavel ? 1000 : 0) + (x.nota ?? 0);
      return pontos(r) > pontos(m) ? r : m;
    });
  };

  const continuar = () => {
    if (!melhor) return;
    onConcluir(
      resultado(ex, {
        nota: notaExercicio(melhor),
        pergunta: `Pronunciar: ${ex.texto}`,
        resposta: [
          `nota ${melhor.nota === null ? '–' : Math.round(melhor.nota)}`,
          melhor.palavras.some((p) => p.erro) ? `palavras com erro: ${melhor.palavras.filter((p) => p.erro).map((p) => p.palavra).join(', ')}` : '',
          melhor.transcricao ? `entendido: "${melhor.transcricao}"` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        esperado: ex.texto,
        pronuncia: melhor,
      }),
    );
  };
  const pular = () => onConcluir(resultado(ex, { nota: null, pulado: true, pergunta: `Pronunciar: ${ex.texto}`, esperado: ex.texto }));

  return (
    <div className="exercicio">
      <div className="ex-rotulo">Leia em voz alta</div>
      <div className="cartao-frase">
        <p className="frase-grande" lang={idioma}>
          <TextoFalado texto={ex.texto} idioma={idioma} />
        </p>
        <Ouvir texto={ex.texto} idioma={idioma} auto={modo === 'licao'} />
        {ex.traducao && <p className="traducao">{ex.traducao}</p>}
        {ex.foco && <p className="small muted">Foco: {ex.foco}</p>}
      </div>
      <Pronunciar texto={ex.texto} idioma={idioma} origem={origem} onResultado={registrar} />
      <div className="ex-acoes">
        <button type="button" className="btn btn-fantasma" onClick={pular}>
          {indisponivel ? 'Pular (sem microfone)' : 'Pular'}
        </button>
        <button type="button" className="btn btn-primario" disabled={!melhor} onClick={continuar}>
          Continuar
        </button>
      </div>
      {tentativas > 1 && melhor && <p className="tiny muted center">Vale a sua melhor gravação: {melhor.nota === null ? '–' : Math.round(melhor.nota)}.</p>}
    </div>
  );
}
