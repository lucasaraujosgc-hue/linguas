// Cliente do serviço de pronúncia (pasta pronuncia/: OpenPronounce numa API FastAPI).
// O app grava o áudio no navegador, manda para cá e este módulo repassa ao serviço Python.

const EXTENSOES = {
  'audio/webm': '.webm',
  'video/webm': '.webm',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/aac': '.aac',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/wave': '.wav',
};

export function erroHttp(status, mensagem) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

export function criarPronuncia(url, { timeoutMs = 120_000 } = {}) {
  const base = String(url || '').replace(/\/+$/, '');
  let cache = { em: 0, valor: null };

  async function status() {
    if (!base) return { configurado: false, disponivel: false, pronto: false, modo: null, idiomas: [], erro: null };
    if (cache.valor && Date.now() - cache.em < 10_000) return cache.valor;
    let valor;
    try {
      const r = await fetch(`${base}/health`, { signal: AbortSignal.timeout(4000) });
      const j = await r.json().catch(() => ({}));
      valor = { configurado: true, disponivel: r.ok, pronto: !!j.pronto, modo: j.modo ?? null, idiomas: j.idiomas ?? [], erro: j.erro ?? null };
    } catch {
      valor = { configurado: true, disponivel: false, pronto: false, modo: null, idiomas: [], erro: 'serviço de pronúncia fora do ar' };
    }
    cache = { em: Date.now(), valor };
    return valor;
  }

  async function avaliar({ audio, tipo, texto, idioma }) {
    if (!base) throw erroHttp(503, 'Serviço de pronúncia não configurado (defina PRONUNCIA_URL).');
    const mime = String(tipo || 'audio/webm').split(';')[0].trim().toLowerCase();
    const form = new FormData();
    form.append('file', new Blob([audio], { type: mime }), `gravacao${EXTENSOES[mime] ?? '.webm'}`);
    form.append('text', texto);
    form.append('lang', idioma);
    let r;
    try {
      r = await fetch(`${base}/assess`, { method: 'POST', body: form, signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      cache = { em: 0, valor: null };
      throw erroHttp(503, e?.name === 'TimeoutError' ? 'A análise da pronúncia demorou demais. Tente de novo.' : 'O serviço de pronúncia está fora do ar.');
    }
    const corpo = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = typeof corpo.detail === 'string' ? corpo.detail : corpo.error || `Erro ${r.status} no serviço de pronúncia.`;
      const st = r.status === 503 ? 503 : r.status >= 500 ? 502 : 400;
      throw erroHttp(st, msg);
    }
    return corpo;
  }

  return { configurado: !!base, status, avaliar };
}
