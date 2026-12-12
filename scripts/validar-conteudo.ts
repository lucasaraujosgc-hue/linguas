// Confere todo o conteúdo do app e da documentação:
//   - os módulos iniciais e os testes de nivelamento (mesma validação dos pacotes importados);
//   - os pacotes de exemplo em docs/exemplos;
//   - se docs/esquema-pacote.schema.json está igual ao esquema do código.
// Uso: npm run validate
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validarModulos, validarPacote } from '../shared/pacote.mjs';
import { ESQUEMA_PACOTE, EXEMPLO_PACOTE } from '../shared/esquema.mjs';
import { MODULOS_BASE, NIVELAMENTOS } from '../src/content';
import { NIVEIS_TESTE } from '../src/lib/nivelamento';

let falhas = 0;
let avisos = 0;
const erro = (onde: string, msgs: string[]) => {
  falhas += msgs.length;
  for (const m of msgs) console.error(`✗ ${onde}: ${m}`);
};
const aviso = (onde: string, msgs: string[]) => {
  avisos += msgs.length;
  for (const m of msgs) console.warn(`! ${onde}: ${m}`);
};

// 1. módulos que vêm com o app
const base = validarModulos(MODULOS_BASE);
erro('módulos iniciais', base.erros);
aviso('módulos iniciais', base.avisos);
for (const m of MODULOS_BASE) if (!m.id.startsWith('base-')) erro('módulos iniciais', [`o id "${m.id}" deve começar com "base-" para não colidir com pacotes`]);

// 2. testes de nivelamento
for (const [idioma, teste] of Object.entries(NIVELAMENTOS)) {
  const onde = `nivelamento ${idioma}`;
  if (teste.idioma !== idioma) erro(onde, ['idioma do teste não confere']);
  const modulo = {
    id: `nivelamento-${idioma}`,
    idioma,
    nivel: 'A1',
    titulo: 'Nivelamento',
    descricao: 'Teste de nivelamento',
    licoes: teste.secoes.map((s) => ({ id: s.id, titulo: s.titulo, exercicios: s.itens.map((i) => i.ex) })),
  };
  const v = validarModulos([modulo]);
  erro(onde, v.erros);
  aviso(onde, v.avisos);
  const tipoEsperado: Record<string, string[]> = { gramatica: ['multipla'], escuta: ['escuta'], leitura: ['leitura'], pronuncia: ['pronuncia'], escrita: ['escrita'] };
  for (const s of teste.secoes) {
    for (const it of s.itens) {
      if (it.id !== it.ex.id) erro(onde, [`${s.id}/${it.id}: o id do item e o do exercício devem ser iguais`]);
      if (!tipoEsperado[s.id].includes(it.ex.tipo)) erro(onde, [`${s.id}/${it.id}: tipo "${it.ex.tipo}" não combina com a seção`]);
    }
    if (s.adaptativa) {
      for (const n of NIVEIS_TESTE) if (!s.itens.some((i) => i.nivel === n)) erro(onde, [`${s.id}: falta pelo menos um item de nível ${n}`]);
      const ordem = s.itens.map((i) => NIVEIS_TESTE.indexOf(i.nivel));
      if (ordem.some((x, i) => i > 0 && x < ordem[i - 1])) erro(onde, [`${s.id}: os itens devem vir em ordem de nível (A1 → C1)`]);
    }
  }
}

// 3. exemplo embutido e pacotes de exemplo da documentação
const ex = validarPacote(EXEMPLO_PACOTE);
erro('EXEMPLO_PACOTE', ex.erros);
const pasta = join(process.cwd(), 'docs', 'exemplos');
for (const nome of readdirSync(pasta).filter((f) => f.endsWith('.json'))) {
  const v = validarPacote(readFileSync(join(pasta, nome), 'utf8'));
  erro(`docs/exemplos/${nome}`, v.erros);
  aviso(`docs/exemplos/${nome}`, v.avisos);
}

// 4. esquema publicado em docs/
const publicado = readFileSync(join(process.cwd(), 'docs', 'esquema-pacote.schema.json'), 'utf8');
if (publicado.trim() !== JSON.stringify(ESQUEMA_PACOTE, null, 2).trim()) erro('docs/esquema-pacote.schema.json', ['desatualizado: rode "npm run schema"']);

const nItens = Object.values(NIVELAMENTOS).reduce((s, t) => s + t.secoes.reduce((x, sec) => x + sec.itens.length, 0), 0);
console.log(`${MODULOS_BASE.length} módulos iniciais e ${nItens} itens de nivelamento conferidos · ${avisos} aviso(s)`);
if (falhas) {
  console.error(`${falhas} problema(s) encontrado(s).`);
  process.exit(1);
}
console.log('Tudo certo.');
