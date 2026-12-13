// Revisões diárias (repetição espaçada) do vocabulário e das frases das lições.
import { useMemo, useState } from 'react';
import type { CartaoSrs } from '../../shared/progresso.mjs';
import { Ouvir } from '../components/Ouvir';
import { TextoFalado } from '../components/TextoFalado';
import { SeletorIdioma, Titulo, useIdioma, Vazio } from '../components/ui';
import { navigate } from '../lib/router';
import { revisar, vencido, descreverIntervalo } from '../lib/srs';
import { atualizarProgresso, registrarAtividade, useProgresso } from '../lib/store';
import { NOME_IDIOMA } from '../lib/util';

const LIMITE_SESSAO = 30;
const NOTAS = [
  { q: 1, rotulo: 'Errei', classe: 'q-errei' },
  { q: 3, rotulo: 'Difícil', classe: 'q-dificil' },
  { q: 4, rotulo: 'Bom', classe: 'q-bom' },
  { q: 5, rotulo: 'Fácil', classe: 'q-facil' },
];

export default function Revisoes() {
  const idioma = useIdioma();
  const cartoes = useProgresso((p) => p.cartoes);
  const todos = useMemo(() => Object.values(cartoes).filter((c) => c.idioma === idioma), [cartoes, idioma]);
  // a fila é montada uma vez por sessão (os cartões errados voltam para o fim)
  const [fila, setFila] = useState<string[] | null>(null);
  const [virado, setVirado] = useState(false);
  const [feitos, setFeitos] = useState(0);
  const vencidos = todos.filter((c) => vencido(c)).sort((a, b) => a.due - b.due);

  const comecar = () => {
    setFila(vencidos.slice(0, LIMITE_SESSAO).map((c) => c.id));
    setFeitos(0);
    setVirado(false);
  };

  if (!fila) {
    return (
      <div className="pagina estreita">
        <Titulo direita={<SeletorIdioma />} sub="O que você erra volta antes; o que você sabe, depois de mais tempo.">
          Revisões
        </Titulo>
        <div className="cartao centro">
          <div className="nota-grande">{vencidos.length}</div>
          <p>{vencidos.length === 1 ? 'cartão para revisar hoje' : 'cartões para revisar hoje'}</p>
          <p className="small muted">
            {todos.length} cartões de {NOME_IDIOMA[idioma].toLowerCase()} no total · {todos.filter((c) => c.ivl >= 21).length} já bem fixados
          </p>
          {vencidos.length > 0 ? (
            <button type="button" className="btn btn-primario btn-bloco" onClick={comecar}>
              Revisar {Math.min(LIMITE_SESSAO, vencidos.length)} cartões
            </button>
          ) : todos.length === 0 ? (
            <p className="muted">Faça uma lição: as palavras e frases novas viram cartões.</p>
          ) : (
            <p className="txt-certo">Tudo em dia por hoje!</p>
          )}
        </div>
      </div>
    );
  }

  const atual: CartaoSrs | undefined = fila.length ? cartoes[fila[0]] : undefined;
  if (!atual) {
    return (
      <div className="pagina estreita">
        <Vazio>
          <h2>Sessão concluída</h2>
          <p>{feitos} revisões feitas.</p>
          <div className="botoes-linha">
            <button type="button" className="btn btn-primario" onClick={() => setFila(null)}>
              Voltar
            </button>
            <button type="button" className="btn" onClick={() => navigate('/trilha')}>
              Ir para a trilha
            </button>
          </div>
        </Vazio>
      </div>
    );
  }

  const responder = (q: number) => {
    const novo = revisar(atual, q);
    atualizarProgresso((p) => {
      p.cartoes[novo.id] = novo;
    });
    registrarAtividade({ revisoes: 1, revisoesCertas: q >= 3 ? 1 : 0, xp: 2, minutos: 0.25 });
    setFeitos((n) => n + 1);
    setFila((f) => (f ? (q < 3 ? [...f.slice(1), f[0]] : f.slice(1)) : f));
    setVirado(false);
  };

  return (
    <div className="pagina estreita">
      <div className="linha-entre">
        <button type="button" className="link" onClick={() => setFila(null)}>
          ← Encerrar
        </button>
        <span className="tiny muted">{fila.length} restantes</span>
      </div>
      <div className="cartao cartao-srs">
        <p className="frase-grande" lang={idioma}>
          <TextoFalado texto={atual.frente} idioma={idioma} />
        </p>
        <Ouvir key={atual.id} texto={atual.frente} idioma={idioma} auto />
        {virado ? (
          <>
            <p className="traducao">{atual.verso}</p>
            {atual.exemplo && (
              <p className="small">
                <span lang={idioma}>
                  <TextoFalado texto={atual.exemplo} idioma={idioma} />
                </span>
                {atual.exemploTraducao && <span className="muted"> · {atual.exemploTraducao}</span>}
              </p>
            )}
            <div className="notas-srs">
              {NOTAS.map((n) => (
                <button key={n.q} type="button" className={`btn ${n.classe}`} onClick={() => responder(n.q)}>
                  {n.rotulo}
                  <span className="tiny">{n.q < 3 ? '10 min' : descreverIntervalo(revisar(atual, n.q))}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <button type="button" className="btn btn-primario btn-bloco" onClick={() => setVirado(true)}>
            Mostrar o significado
          </button>
        )}
      </div>
    </div>
  );
}
