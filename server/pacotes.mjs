// Pacotes de módulos guardados no servidor, para sincronizar entre aparelhos.
// Remover um pacote deixa uma "lápide" (removido_em), para que os outros aparelhos também o apaguem.
import { validarPacote } from '../shared/pacote.mjs';

export function criarPacotes(db) {
  const listar = db.prepare('SELECT id, idioma, titulo, importado_em, removido_em, at FROM pacotes ORDER BY importado_em');
  const obter = db.prepare('SELECT id, json, importado_em, removido_em, at FROM pacotes WHERE id = ?');
  const gravar = db.prepare(`
    INSERT INTO pacotes (id, idioma, titulo, json, importado_em, removido_em, at) VALUES (?, ?, ?, ?, ?, NULL, ?)
    ON CONFLICT(id) DO UPDATE SET idioma = excluded.idioma, titulo = excluded.titulo, json = excluded.json,
      importado_em = excluded.importado_em, removido_em = NULL, at = excluded.at
  `);
  const remover = db.prepare('UPDATE pacotes SET json = NULL, removido_em = ?, at = ? WHERE id = ?');

  return {
    indice() {
      return listar.all().map((r) => ({
        id: r.id,
        idioma: r.idioma,
        titulo: r.titulo,
        importadoEm: r.importado_em,
        removidoEm: r.removido_em ?? null,
        at: r.at,
      }));
    },

    obter(id) {
      const r = obter.get(id);
      if (!r || r.removido_em || !r.json) return null;
      return { pacote: JSON.parse(r.json), importadoEm: r.importado_em, at: r.at };
    },

    /** Valida e grava (um pacote com o mesmo id é substituído). Devolve { ok, erros, avisos, at }. */
    salvar(id, pacote, importadoEm = Date.now()) {
      const v = validarPacote(pacote);
      if (!v.ok) return { ok: false, erros: v.erros, avisos: v.avisos };
      if (v.pacote.id !== id) return { ok: false, erros: [`o id do pacote ("${v.pacote.id}") não confere com o endereço ("${id}")`], avisos: [] };
      const agora = Date.now();
      const quando = Number.isFinite(importadoEm) ? Number(importadoEm) : agora;
      gravar.run(id, v.pacote.idioma, v.pacote.titulo, JSON.stringify(v.pacote), quando, agora);
      return { ok: true, erros: [], avisos: v.avisos, at: agora };
    },

    remover(id) {
      const agora = Date.now();
      const r = remover.run(agora, agora, id);
      return r.changes > 0;
    },
  };
}
