// Progresso: o ciclo de avaliação (exportar → Claude → importar), as avaliações recebidas e os números.
import { useRef, useState, type DragEvent } from 'react';
import type { Habilidade, Idioma } from '../../shared/pacote.mjs';
import { IconBaixar, IconCopiar, IconEnviar, IconLixo, IconProfessor } from '../components/Icons';
import { Barra, COR_IDIOMA, Selo, Titulo } from '../components/ui';
import { gerarExportacao, marcarExportacao, nomeArquivoExportacao, PEDIDO_AVALIACAO, ultimaExportacao } from '../lib/exportar';
import { analisarImportacao, avaliacoes, importarPacote, removerPacote, usePacotes, type AnaliseImportacao } from '../lib/pacotes';
import { faixa } from '../lib/pronuncia';
import { getProgresso, sequenciaDias, useProgresso } from '../lib/store';
import { toast } from '../lib/toast';
import { estadoModulo, modulosDaTrilha, nivelAtual, nivelamentosDe } from '../lib/trilha';
import { baixarArquivo, copiarTexto, dataCurta, NOME_HAB, NOME_IDIOMA, pct } from '../lib/util';
import { ResultadoNivelamento } from './Nivelamento';

export default function Progresso() {
  const p = useProgresso((s) => s);
  const pacotes = usePacotes();
  const [analise, setAnalise] = useState<AnaliseImportacao | null>(null);
  const [colar, setColar] = useState(false);
  const [textoColado, setTextoColado] = useState('');
  const [arrastando, setArrastando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const ultExp = ultimaExportacao();
  const licoesDesde = Object.values(p.licoes).filter((l) => l.at > ultExp).length;

  const exportar = () => {
    const dados = gerarExportacao(getProgresso());
    baixarArquivo(nomeArquivoExportacao(), JSON.stringify(dados, null, 2));
    marcarExportacao();
    toast('Arquivo de resultados baixado');
  };
  const copiarPedido = async () => toast((await copiarTexto(PEDIDO_AVALIACAO)) ? 'Mensagem copiada' : 'Não consegui copiar');
  const copiarResultados = async () => toast((await copiarTexto(JSON.stringify(gerarExportacao(getProgresso())))) ? 'Resultados copiados (cole na conversa)' : 'Não consegui copiar');

  const lerArquivo = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) return setAnalise({ ok: false, erros: ['arquivo grande demais (máximo 3 MB)'], avisos: [], pacote: null, substitui: [], jaImportado: false });
    setAnalise(analisarImportacao(await f.text()));
  };
  const soltar = (e: DragEvent) => {
    e.preventDefault();
    setArrastando(false);
    void lerArquivo(e.dataTransfer.files[0]);
  };
  const confirmarImportacao = () => {
    if (!analise?.pacote) return;
    try {
      importarPacote(analise.pacote);
      toast(`Pacote "${analise.pacote.titulo}" importado`);
      setAnalise(null);
      setTextoColado('');
      setColar(false);
    } catch (e) {
      toast((e as Error).message);
    }
  };

  return (
    <div className="pagina">
      <Titulo sub="Exporte seus resultados, envie para o Claude avaliar e importe os módulos novos que ele gerar.">Progresso e avaliação</Titulo>

      <section className="cartao ciclo">
        <h2>Ciclo de avaliação</h2>
        <ol className="passos">
          <li>
            <div>
              <b>Exporte seus resultados</b>
              <p className="small muted">
                Um arquivo JSON com nivelamentos, notas e erros de cada lição, pronúncia e textos livres. Ele já leva as instruções e o formato do pacote.
                {ultExp ? ` Última exportação: ${dataCurta(ultExp)}${licoesDesde ? `, com ${licoesDesde} lição(ões) feitas depois` : ''}.` : ''}
              </p>
              <div className="botoes-linha">
                <button type="button" className="btn btn-primario" onClick={exportar}>
                  <IconBaixar /> Baixar resultados
                </button>
                <button type="button" className="btn btn-fantasma" onClick={() => void copiarResultados()}>
                  <IconCopiar /> Copiar como texto
                </button>
              </div>
            </div>
          </li>
          <li>
            <div>
              <b>Envie para o Claude</b>
              <p className="small muted">Numa conversa, anexe o arquivo (ou cole o texto) com esta mensagem. Ele avalia cada módulo e devolve um pacote por idioma.</p>
              <blockquote className="pedido">{PEDIDO_AVALIACAO}</blockquote>
              <button type="button" className="btn btn-fantasma" onClick={() => void copiarPedido()}>
                <IconCopiar /> Copiar mensagem
              </button>
            </div>
          </li>
          <li>
            <div>
              <b>Importe os pacotes</b>
              <p className="small muted">O arquivo .json que o Claude gerar (ou o JSON copiado da resposta). O app confere tudo antes de importar.</p>
              <div
                className={'zona-arquivo' + (arrastando ? ' ativa' : '')}
                onDragOver={(e) => {
                  e.preventDefault();
                  setArrastando(true);
                }}
                onDragLeave={() => setArrastando(false)}
                onDrop={soltar}
              >
                <input ref={arquivo} type="file" accept=".json,application/json" hidden onChange={(e) => void lerArquivo(e.target.files?.[0]).finally(() => (e.target.value = ''))} />
                <button type="button" className="btn" onClick={() => arquivo.current?.click()}>
                  <IconEnviar /> Escolher arquivo
                </button>
                <span className="small muted">ou arraste o arquivo para cá</span>
                <button type="button" className="link" onClick={() => setColar((c) => !c)}>
                  {colar ? 'Fechar' : 'Colar o JSON'}
                </button>
              </div>
              {colar && (
                <div className="colar">
                  <textarea className="input-texto mono" rows={8} value={textoColado} onChange={(e) => setTextoColado(e.target.value)} placeholder='{"formato": "linguas.pacote", ...}' spellCheck={false} />
                  <button type="button" className="btn" disabled={!textoColado.trim()} onClick={() => setAnalise(analisarImportacao(textoColado.trim().replace(/^```(json)?\s*|\s*```$/g, '')))}>
                    Conferir
                  </button>
                </div>
              )}
              {analise && <PreviaImportacao a={analise} onConfirmar={confirmarImportacao} onCancelar={() => setAnalise(null)} />}
            </div>
          </li>
        </ol>
      </section>

      <Avaliacoes />

      <div className="grade-2">
        {(['en', 'it'] as Idioma[]).map((i) => (
          <ResumoIdioma key={i} idioma={i} />
        ))}
      </div>

      <section className="cartao">
        <h2>Atividade</h2>
        <div className="numeros">
          <div>
            <b>{sequenciaDias(p)}</b>
            <span>dias seguidos</span>
          </div>
          <div>
            <b>{Object.keys(p.dias).length}</b>
            <span>dias estudados</span>
          </div>
          <div>
            <b>{Math.round(Object.values(p.dias).reduce((s, d) => s + d.minutos, 0))}</b>
            <span>minutos no total</span>
          </div>
          <div>
            <b>{Object.values(p.licoes).reduce((s, l) => s + l.tentativas, 0)}</b>
            <span>lições feitas</span>
          </div>
        </div>
      </section>

      <section className="cartao">
        <h2>Pacotes importados</h2>
        {pacotes.length === 0 && <p className="muted small">Nenhum ainda. O primeiro chega depois da primeira avaliação.</p>}
        {[...pacotes].reverse().map((e) => (
          <div key={e.pacote.id} className="pacote-item">
            <Selo cor={COR_IDIOMA[e.pacote.idioma]}>{e.pacote.idioma.toUpperCase()}</Selo>
            <div className="pacote-info">
              <b>{e.pacote.titulo}</b>
              <span className="tiny muted">
                {e.pacote.modulos.length} módulo(s) · importado em {dataCurta(e.importadoEm)} · {e.pacote.id}
              </span>
            </div>
            <button
              type="button"
              className="icone-btn"
              aria-label={`Remover ${e.pacote.titulo}`}
              onClick={() => {
                if (window.confirm(`Remover o pacote "${e.pacote.titulo}"? Os módulos dele saem da trilha (as notas que você já tirou continuam guardadas).`)) removerPacote(e.pacote.id);
              }}
            >
              <IconLixo />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

function PreviaImportacao({ a, onConfirmar, onCancelar }: { a: AnaliseImportacao; onConfirmar: () => void; onCancelar: () => void }) {
  if (!a.ok || !a.pacote) {
    return (
      <div className="previa erro">
        <b>O arquivo não pode ser importado:</b>
        <ul>
          {a.erros.slice(0, 15).map((e, i) => (
            <li key={i}>{e}</li>
          ))}
          {a.erros.length > 15 && <li>… e mais {a.erros.length - 15} problema(s).</li>}
        </ul>
        <p className="small">Se o pacote veio do Claude, copie estes erros e peça para ele corrigir o JSON.</p>
        <button type="button" className="btn btn-fantasma" onClick={onCancelar}>
          Fechar
        </button>
      </div>
    );
  }
  const pk = a.pacote;
  const licoes = pk.modulos.reduce((s, m) => s + m.licoes.length, 0);
  const exercicios = pk.modulos.reduce((s, m) => s + m.licoes.reduce((t, l) => t + l.exercicios.length, 0), 0);
  return (
    <div className="previa">
      <div className="linha-entre">
        <b>{pk.titulo}</b>
        <Selo cor={COR_IDIOMA[pk.idioma]}>{NOME_IDIOMA[pk.idioma]}</Selo>
      </div>
      <p className="small muted">
        {pk.modulos.length} módulo(s), {licoes} lições, {exercicios} exercícios{pk.autor ? ` · por ${pk.autor}` : ''}
      </p>
      <ul className="lista small">
        {pk.modulos.map((m) => (
          <li key={m.id}>
            <b>{m.nivel}</b> {m.titulo} <span className="muted">({m.licoes.length} lições)</span>
          </li>
        ))}
      </ul>
      {pk.avaliacao && <p className="small">Traz uma avaliação{pk.avaliacao.nivelEstimado ? ` (nível estimado: ${pk.avaliacao.nivelEstimado})` : ''}.</p>}
      {a.jaImportado && <p className="aviso">Este pacote já foi importado: importar de novo substitui a versão anterior.</p>}
      {a.substitui.length > 0 && <p className="aviso">Substitui {a.substitui.length} módulo(s) que já existem: {a.substitui.join(', ')}. As notas das lições com o mesmo id continuam.</p>}
      {a.avisos.length > 0 && (
        <details className="small">
          <summary>{a.avisos.length} aviso(s)</summary>
          <ul>
            {a.avisos.slice(0, 20).map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </details>
      )}
      <div className="botoes-linha">
        <button type="button" className="btn btn-primario" onClick={onConfirmar}>
          Importar
        </button>
        <button type="button" className="btn btn-fantasma" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function Avaliacoes() {
  usePacotes();
  const lista = avaliacoes();
  if (!lista.length) return null;
  return (
    <section className="cartao professor">
      <div className="professor-topo">
        <IconProfessor />
        <h2>Avaliações do professor</h2>
      </div>
      {lista.slice(0, 4).map((a) => (
        <div key={a.pacoteId} className="avaliacao">
          <div className="linha-entre">
            <span>
              <Selo cor={COR_IDIOMA[a.idioma]}>{NOME_IDIOMA[a.idioma]}</Selo> {a.avaliacao.nivelEstimado && <b>Nível {a.avaliacao.nivelEstimado}</b>}
            </span>
            <span className="tiny muted">{dataCurta(a.importadoEm)}</span>
          </div>
          <p>{a.avaliacao.resumo}</p>
          {a.avaliacao.pontosFortes && a.avaliacao.pontosFortes.length > 0 && (
            <>
              <b className="small">Pontos fortes</b>
              <ul className="lista small">
                {a.avaliacao.pontosFortes.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
          {a.avaliacao.aMelhorar && a.avaliacao.aMelhorar.length > 0 && (
            <>
              <b className="small">A melhorar</b>
              <ul className="lista small">
                {a.avaliacao.aMelhorar.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
          {a.avaliacao.proximosPassos && a.avaliacao.proximosPassos.length > 0 && (
            <>
              <b className="small">Próximos passos</b>
              <ul className="lista small">
                {a.avaliacao.proximosPassos.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      ))}
    </section>
  );
}

function ResumoIdioma({ idioma }: { idioma: Idioma }) {
  const p = useProgresso((s) => s);
  usePacotes();
  const nivel = nivelAtual(p, idioma);
  const estados = modulosDaTrilha(idioma).map((i) => estadoModulo(p, i));
  const hab: Partial<Record<Habilidade, { a: number; t: number }>> = {};
  for (const r of Object.values(p.licoes)) {
    if (r.idioma !== idioma) continue;
    for (const [h, c] of Object.entries(r.porHabilidade)) {
      const x = hab[h as Habilidade] ?? { a: 0, t: 0 };
      x.a += c!.acertos;
      x.t += c!.total;
      hab[h as Habilidade] = x;
    }
  }
  const pron = Object.values(p.pronuncias)
    .filter((r) => r.idioma === idioma && r.fonte === 'openpronounce' && r.confiavel && r.nota !== null)
    .sort((a, b) => b.em - a.em)
    .slice(0, 10);
  const mediaPron = pron.length ? Math.round(pron.reduce((s, r) => s + (r.nota ?? 0), 0) / pron.length) : null;
  const ultimoNiv = nivelamentosDe(p, idioma)[0];

  return (
    <section className="cartao" style={{ borderTop: `4px solid ${COR_IDIOMA[idioma]}` }}>
      <div className="linha-entre">
        <h2>{NOME_IDIOMA[idioma]}</h2>
        <Selo cor={COR_IDIOMA[idioma]}>{nivel.fonte === 'padrao' ? '?' : nivel.nivel}</Selo>
      </div>
      <p className="small muted">
        {estados.filter((e) => e.status === 'concluido').length} de {estados.length} módulos concluídos
        {mediaPron !== null ? ` · pronúncia (últimas ${pron.length}): ` : ''}
        {mediaPron !== null && <b style={{ color: faixa({ nota: mediaPron, fonte: 'openpronounce' }).cor }}>{mediaPron}</b>}
      </p>
      {Object.keys(hab).length > 0 ? (
        Object.entries(hab).map(([h, x]) => (
          <div key={h} className="hab-linha">
            <span>{NOME_HAB[h as Habilidade]}</span>
            <Barra valor={x!.t ? x!.a / x!.t : 0} />
            <b>{x!.t ? pct(x!.a / x!.t) : '–'}</b>
          </div>
        ))
      ) : (
        <p className="muted small">As notas por habilidade aparecem depois das primeiras lições.</p>
      )}
      {ultimoNiv && (
        <>
          <h3>Último nivelamento ({dataCurta(ultimoNiv.concluidoEm)})</h3>
          <ResultadoNivelamento n={ultimoNiv} compacto />
        </>
      )}
    </section>
  );
}
