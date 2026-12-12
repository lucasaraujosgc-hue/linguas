/** Mostra uma mensagem rápida no rodapé (o App escuta o evento). */
export const toast = (msg: string) => window.dispatchEvent(new CustomEvent('linguas-toast', { detail: msg }));
