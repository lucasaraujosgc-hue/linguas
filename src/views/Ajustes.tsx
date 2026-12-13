// Ajustes: voz, metas, sincronização com a VPS e serviço de pronúncia.
import { useState, type FormEvent } from 'react';
import type { Idioma } from '../../shared/pacote.mjs';
import { Titulo } from '../components/ui';
import { atualizarStatus, entrar, sair, sincronizar, ultimaSincronizacao, useStatusServidor } from '../lib/api';
import { sincronizarPacotes } from '../lib/pacotes';
import { apagarDadosLocais, mudarAjustes, useAjustes } from '../lib/store';
import { toast } from '../lib/toast';
import { falar, ttsDisponivel, useVozes } from '../lib/tts';
import { NOME_IDIOMA } from '../lib/util';

const FRASE_TESTE: Record<Idioma, string> = { en: 'Hello! This is how I sound in English.', it: 'Ciao! Questa è la mia voce in italiano.' };

function Voz({ idioma }: { idioma: Idioma }) {
  const aj = useAjustes();
  const vozes = useVozes(idioma);
  const campo = idioma === 'en' ? 'vozEn' : 'vozIt';
  return (
    <div className="campo">
      <label className="rotulo" htmlFor={`voz-${idioma}`}>
        Voz em {NOME_IDIOMA[idioma].toLowerCase()}
      </label>
      <div className="linha">
        <select id={`voz-${idioma}`} value={aj[campo]} onChange={(e) => mudarAjustes({ [campo]: e.target.value })}>
          <option value="">Automática</option>
          {vozes.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
        <button type="button" className="btn" onClick={() => falar(FRASE_TESTE[idioma], idioma)}>
          Testar
        </button>
      </div>
      {vozes.length === 0 && <p className="tiny muted">Nenhuma voz deste idioma encontrada. No Android, instale-a em Configurações → Idioma → Saída de texto para fala; no iPhone, em Ajustes → Acessibilidade → Conteúdo Falado → Vozes.</p>}
    </div>
  );
}

export default function Ajustes() {
  const aj = useAjustes();
  const st = useStatusServidor();
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [entrando, setEntrando] = useState(false);
  const conectado = !!st && (!st.authRequired || st.authed);

  const fazerLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErro('');
    setEntrando(true);
    try {
      await entrar(senha);
      setSenha('');
      toast('Conectado: o progresso agora sincroniza');
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setEntrando(false);
    }
  };

  return (
    <div className="pagina estreita">
      <Titulo>Ajustes</Titulo>

      <section className="cartao">
        <h2>Você</h2>
        <div className="campo">
          <label className="rotulo" htmlFor="nome">
            Seu nome (vai na exportação)
          </label>
          <input id="nome" value={aj.nome} onChange={(e) => mudarAjustes({ nome: e.target.value.slice(0, 60) })} placeholder="Opcional" />
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="meta">
            Meta diária: {aj.metaMinutos} minutos
          </label>
          <input id="meta" type="range" min={5} max={90} step={5} value={aj.metaMinutos} onChange={(e) => mudarAjustes({ metaMinutos: Number(e.target.value) })} />
        </div>
      </section>

      <section className="cartao">
        <h2>Aparência e sons</h2>
        <div className="campo">
          <span className="rotulo">Tema</span>
          <div className="seg seg-cheio" role="radiogroup" aria-label="Tema">
            {(
              [
                ['auto', 'Automático'],
                ['claro', 'Claro'],
                ['escuro', 'Escuro'],
              ] as const
            ).map(([v, nome]) => (
              <button key={v} type="button" role="radio" aria-checked={aj.tema === v} className={aj.tema === v ? 'ativo' : ''} onClick={() => mudarAjustes({ tema: v })}>
                {nome}
              </button>
            ))}
          </div>
          <p className="tiny muted">No automático, o app segue o modo claro ou escuro do iPhone.</p>
        </div>
        <label className="interruptor">
          <span>Sons de acerto, erro e fim de lição</span>
          <input type="checkbox" role="switch" checked={aj.sons} onChange={(e) => mudarAjustes({ sons: e.target.checked })} />
        </label>
      </section>

      <section className="cartao">
        <h2>Voz do navegador</h2>
        {!ttsDisponivel() ? (
          <p className="aviso">Este navegador não tem síntese de voz. Use o Chrome, o Edge ou o Safari.</p>
        ) : (
          <>
            <Voz idioma="en" />
            <div className="campo">
              <span className="rotulo">Sotaque do inglês</span>
              <div className="seg">
                {(['en-US', 'en-GB'] as const).map((s) => (
                  <button key={s} type="button" className={aj.sotaqueEn === s ? 'ativo' : ''} onClick={() => mudarAjustes({ sotaqueEn: s, vozEn: '' })}>
                    {s === 'en-US' ? 'Americano' : 'Britânico'}
                  </button>
                ))}
              </div>
            </div>
            <Voz idioma="it" />
            <div className="campo">
              <label className="rotulo" htmlFor="vel">
                Velocidade da fala: {aj.velocidade.toFixed(2).replace('.', ',')}×
              </label>
              <input id="vel" type="range" min={0.6} max={1.2} step={0.05} value={aj.velocidade} onChange={(e) => mudarAjustes({ velocidade: Number(e.target.value) })} />
            </div>
            <label className="interruptor">
              <span>Tocar o áudio sozinho quando o exercício abrir</span>
              <input type="checkbox" role="switch" checked={aj.autoOuvir} onChange={(e) => mudarAjustes({ autoOuvir: e.target.checked })} />
            </label>
          </>
        )}
      </section>

      <section className="cartao">
        <h2>Sincronização com a VPS</h2>
        {!st ? (
          <p className="muted">Servidor não encontrado: o progresso fica só neste aparelho.</p>
        ) : conectado ? (
          <>
            <p>
              <span className="txt-certo">Conectado.</span> O progresso e os pacotes sincronizam entre os seus aparelhos.
              {ultimaSincronizacao() ? ` Última sincronização: ${new Date(ultimaSincronizacao()).toLocaleTimeString('pt-BR')}.` : ''}
            </p>
            <div className="botoes-linha">
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  const ok = await sincronizar();
                  await sincronizarPacotes();
                  toast(ok ? 'Sincronizado' : 'Não consegui sincronizar');
                }}
              >
                Sincronizar agora
              </button>
              {st.authRequired && (
                <button type="button" className="btn btn-fantasma" onClick={sair}>
                  Sair
                </button>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={fazerLogin} className="campo">
            <label className="rotulo" htmlFor="senha">
              Senha do app (APP_PASSWORD)
            </label>
            <div className="linha">
              <input id="senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
              <button type="submit" className="btn btn-primario" disabled={!senha || entrando}>
                Entrar
              </button>
            </div>
            {erro && <p className="txt-erro small">{erro}</p>}
          </form>
        )}
      </section>

      <section className="cartao">
        <h2>Serviço de pronúncia</h2>
        {!st ? (
          <p className="muted">Sem servidor: a pronúncia usa o reconhecimento de voz do navegador.</p>
        ) : !conectado ? (
          <p className="muted">Entre com a senha para usar o OpenPronounce.</p>
        ) : !st.pronuncia.configurado ? (
          <p className="muted">Não configurado no servidor (PRONUNCIA_URL vazio).</p>
        ) : st.pronuncia.disponivel ? (
          <p>
            <span className="txt-certo">OpenPronounce no ar</span> · modo {st.pronuncia.modo} · {st.pronuncia.pronto ? 'modelos carregados' : 'carregando os modelos (na primeira vez, o download leva alguns minutos)'}
            {st.pronuncia.erro ? ` · ${st.pronuncia.erro}` : ''}
          </p>
        ) : (
          <p className="txt-erro">Fora do ar{st.pronuncia.erro ? `: ${st.pronuncia.erro}` : ''}. Confira o contêiner "pronuncia" na VPS.</p>
        )}
        <button type="button" className="btn btn-fantasma" onClick={() => void atualizarStatus()}>
          Verificar de novo
        </button>
      </section>

      <section className="cartao">
        <h2>Sobre</h2>
        <p className="small">
          Academia de Línguas, software livre (AGPL-3.0). Código-fonte:{' '}
          <a className="link" href="https://github.com/lucasaraujosgc-hue/linguas" target="_blank" rel="noreferrer">
            github.com/lucasaraujosgc-hue/linguas
          </a>
          .
        </p>
        <p className="small muted">
          Avaliação de pronúncia pelo{' '}
          <a className="link" href="https://github.com/OpenPronounce/OpenPronounce" target="_blank" rel="noreferrer">
            OpenPronounce
          </a>{' '}
          (AGPL-3.0). Voz pela Web Speech API do navegador.
        </p>
      </section>

      <section className="cartao">
        <h2>Dados deste aparelho</h2>
        <p className="small muted">Apaga o progresso e os pacotes guardados neste navegador. O que já foi sincronizado com a VPS continua lá e volta no próximo login.</p>
        <button
          type="button"
          className="btn btn-perigo"
          onClick={() => {
            if (window.confirm('Apagar todos os dados deste aparelho?')) {
              apagarDadosLocais();
              location.reload();
            }
          }}
        >
          Apagar dados deste aparelho
        </button>
      </section>
    </div>
  );
}
