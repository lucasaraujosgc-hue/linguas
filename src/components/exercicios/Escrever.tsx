// Escrita livre: sem nota automática; o texto vai na exportação para ser corrigido.
import { useState } from 'react';
import type { ExEscrita } from '../../../shared/pacote.mjs';
import { NOME_IDIOMA } from '../../lib/util';
import { resultado, type PropsExercicio } from './tipos';

export function ExEscritaView({ ex, idioma, onConcluir }: PropsExercicio<ExEscrita>) {
  const [texto, setTexto] = useState('');
  const palavras = texto.trim() ? texto.trim().split(/\s+/).length : 0;
  const minimo = ex.minPalavras ?? 0;
  return (
    <div className="exercicio">
      <div className="ex-rotulo">Escreva em {NOME_IDIOMA[idioma].toLowerCase()}</div>
      <h2 className="ex-enunciado">{ex.proposta}</h2>
      {ex.dica && <p className="dica">{ex.dica}</p>}
      <textarea className="input-texto" rows={7} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva aqui, sem tradutor" lang={idioma} spellCheck={false} />
      <p className="tiny muted">
        {palavras} palavra(s){minimo ? ` · mínimo sugerido: ${minimo}` : ''}. Não há nota automática: o texto vai na exportação para ser corrigido na avaliação.
      </p>
      <div className="ex-acoes">
        <button type="button" className="btn btn-fantasma" onClick={() => onConcluir(resultado(ex, { pulado: true, pergunta: ex.proposta }))}>
          Pular
        </button>
        <button type="button" className="btn btn-primario" disabled={!palavras} onClick={() => onConcluir(resultado(ex, { pergunta: ex.proposta, resposta: texto.trim(), escrita: texto.trim() }))}>
          Enviar texto
        </button>
      </div>
    </div>
  );
}
