// Grava docs/esquema-pacote.schema.json a partir de shared/esquema.mjs.
// Uso: npm run schema
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ESQUEMA_PACOTE } from '../shared/esquema.mjs';

const destino = join(process.cwd(), 'docs', 'esquema-pacote.schema.json');
writeFileSync(destino, JSON.stringify(ESQUEMA_PACOTE, null, 2) + '\n');
console.log(`Esquema gravado em ${destino}`);
