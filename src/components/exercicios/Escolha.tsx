// Múltipla escolha, compreensão auditiva e leitura.
import { useMemo, useState } from 'react';
import type { ExEscuta, ExLeitura, ExMultipla } from '../../../shared/pacote.mjs';
import { ordemEmbaralhada } from '../../lib/util';
import { Ouvir } from '../Ouvir';
import { TextoFalado } from '../TextoFalado';
import { Feedback } from './Feedback';
import { resultado, type PropsExercicio } from './tipos';

const NAO_SEI = -1;

function Opcoes({
  opcoes,
  ordem,
  escolha,
  setEscolha,
  correta,
  travado,
  naoSei,
}: {
  opcoes: string[];
  ordem: number[];
  escolha: number | null;
  setEscolha: (i: number) => void;
  correta?: number;
  travado: boolean;
  naoSei: boolean;
}) {
  const classe = (i: number) => {
    if (!travado) return escolha === i ? ' escolhida' : '';
    if (i === correta) return ' correta';
    if (i === escolha) return ' errada';
    return ' apagada';
  };
  return (
    <div className="opcoes">
      {ordem.map((i) => (
        <button key={i} type="button" className={'opcao' + classe(i)} onClick={() => !travado && setEscolha(i)} disabled={travado && i !== correta && i !== escolha}>
          {opcoes[i]}
        </button>
      ))}
      {naoSei && (
        <button type="button" className={'opcao nao-sei' + (escolha === NAO_SEI ? ' escolhida' : '')} onClick={() => !travado && setEscolha(NAO_SEI)}>
          Não sei
        </button>
      )}
    </div>
  );
}

export function ExEscolha({ ex, idioma, modo, semente, onConcluir }: PropsExercicio<ExMultipla | ExEscuta>) {
  const ordem = useMemo(() => ordemEmbaralhada(ex.opcoes.length, semente + ex.id), [ex, semente]);
  const [escolha, setEscolha] = useState<number | null>(null);
  const [verificado, setVerificado] = useState(false);
  const escuta = ex.tipo === 'escuta';
  const audio = ex.ouvir;
  const pergunta = escuta ? ex.pergunta : ex.enunciado;

  const fim = () =>
    onConcluir(
      resultado(ex, {
        nota: escolha === ex.correta ? 1 : 0,
        pergunta: escuta ? `${ex.pergunta} [áudio: ${ex.ouvir}]` : ex.enunciado,
        resposta: escolha === null || escolha === NAO_SEI ? 'Não sei' : ex.opcoes[escolha],
        esperado: ex.opcoes[ex.correta],
      }),
    );

  const confirmar = () => {
    if (escolha === null) return;
    if (modo === 'teste') fim();
    else setVerificado(true);
  };

  return (
    <div className="exercicio">
      <div className="ex-rotulo">{escuta ? 'Ouça e responda' : 'Escolha a opção correta'}</div>
      {audio && <Ouvir texto={audio} idioma={idioma} auto grande={escuta} rotulo="Ouvir" />}
      <h2 className="ex-enunciado">
        <TextoFalado texto={pergunta} idioma={idioma} detectar />
      </h2>
      <Opcoes opcoes={ex.opcoes} ordem={ordem} escolha={escolha} setEscolha={setEscolha} correta={ex.correta} travado={verificado} naoSei={modo === 'teste'} />
      {!verificado && (
        <div className="ex-acoes">
          <button type="button" className="btn btn-primario" disabled={escolha === null} onClick={confirmar}>
            {modo === 'teste' ? 'Confirmar' : 'Verificar'}
          </button>
        </div>
      )}
      {verificado && (
        <Feedback veredito={escolha === ex.correta ? 'certo' : 'errado'} esperado={ex.opcoes[ex.correta]} explicacao={ex.explicacao} idioma={idioma} onContinuar={fim}>
          {escuta && (
            <p className="small">
              Áudio:{' '}
              <i>
                <TextoFalado texto={ex.ouvir} idioma={idioma} />
              </i>
            </p>
          )}
        </Feedback>
      )}
    </div>
  );
}

export function ExLeituraView({ ex, idioma, modo, semente, onConcluir }: PropsExercicio<ExLeitura>) {
  const ordens = useMemo(() => ex.perguntas.map((q, i) => ordemEmbaralhada(q.opcoes.length, `${semente}${ex.id}-${i}`)), [ex, semente]);
  const [escolhas, setEscolhas] = useState<(number | null)[]>(() => ex.perguntas.map(() => null));
  const [verificado, setVerificado] = useState(false);
  const [traducao, setTraducao] = useState(false);
  const acertos = escolhas.filter((e, i) => e === ex.perguntas[i].correta).length;
  const todas = escolhas.every((e) => e !== null);

  const fim = () =>
    onConcluir(
      resultado(ex, {
        nota: acertos / ex.perguntas.length,
        unidades: ex.perguntas.length,
        acertos,
        pergunta: ex.perguntas.map((q) => q.pergunta).join(' | '),
        resposta: escolhas.map((e, i) => (e === null || e === NAO_SEI ? 'Não sei' : ex.perguntas[i].opcoes[e])).join(' | '),
        esperado: ex.perguntas.map((q) => q.opcoes[q.correta]).join(' | '),
      }),
    );

  return (
    <div className="exercicio">
      <div className="ex-rotulo">Leia e responda</div>
      <div className="leitura-texto">
        <p lang={idioma}>
          <TextoFalado texto={ex.texto} idioma={idioma} />
        </p>
        <Ouvir texto={ex.texto} idioma={idioma} />
        {ex.traducao && modo === 'licao' && verificado && (
          <button type="button" className="link" onClick={() => setTraducao((t) => !t)}>
            {traducao ? 'Esconder tradução' : 'Ver tradução'}
          </button>
        )}
        {traducao && ex.traducao && <p className="muted small">{ex.traducao}</p>}
      </div>
      {ex.perguntas.map((q, i) => (
        <div key={i} className="pergunta-leitura">
          <h3>
            <TextoFalado texto={q.pergunta} idioma={idioma} detectar />
          </h3>
          <Opcoes
            opcoes={q.opcoes}
            ordem={ordens[i]}
            escolha={escolhas[i]}
            setEscolha={(v) => setEscolhas((s) => s.map((x, j) => (j === i ? v : x)))}
            correta={q.correta}
            travado={verificado}
            naoSei={modo === 'teste'}
          />
          {verificado && q.explicacao && <p className="small muted">{q.explicacao}</p>}
        </div>
      ))}
      {!verificado && (
        <div className="ex-acoes">
          <button type="button" className="btn btn-primario" disabled={!todas} onClick={() => (modo === 'teste' ? fim() : setVerificado(true))}>
            {modo === 'teste' ? 'Confirmar' : 'Verificar'}
          </button>
        </div>
      )}
      {verificado && (
        <Feedback veredito={acertos === ex.perguntas.length ? 'certo' : acertos > 0 ? 'quase' : 'errado'} aviso={`${acertos} de ${ex.perguntas.length} perguntas certas.`} idioma={idioma} onContinuar={fim} />
      )}
    </div>
  );
}
