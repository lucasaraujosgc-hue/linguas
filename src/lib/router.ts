import { useSyncExternalStore } from 'react';

// Roteador mínimo baseado no "#/" da URL (funciona offline e em qualquer hospedagem).

function current() {
  const h = window.location.hash.replace(/^#/, '') || '/';
  return h.startsWith('/') ? h : '/' + h;
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute() {
  const path = useSyncExternalStore(subscribe, current, () => '/');
  const [pathname, query = ''] = path.split('?');
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const params = new URLSearchParams(query);
  return { path: pathname, parts, params };
}

export function navigate(to: string) {
  const target = to.startsWith('#') ? to : '#' + to;
  if (window.location.hash !== target) window.location.hash = target;
  window.scrollTo(0, 0);
}

export function back(fallback = '/') {
  if (window.history.length > 1) window.history.back();
  else navigate(fallback);
}
