// Conteúdo que vem com o app: os testes de nivelamento e um módulo inicial por idioma.
// O resto da trilha chega em pacotes JSON (veja docs/formato-pacote.md).
import type { Idioma, Modulo } from '../../shared/pacote.mjs';
import type { TesteNivelamento } from '../lib/nivelamento';
import { MODULO_EN } from './modulos/en';
import { MODULO_IT } from './modulos/it';
import { NIVELAMENTO_EN } from './nivelamento/en';
import { NIVELAMENTO_IT } from './nivelamento/it';

export const MODULOS_BASE: Modulo[] = [MODULO_EN, MODULO_IT];

export const NIVELAMENTOS: Record<Idioma, TesteNivelamento> = { en: NIVELAMENTO_EN, it: NIVELAMENTO_IT };
