// Atajos de la página. No usa three, para que la versión plana no lo descargue.
export const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as unknown as T;
export const html = document.documentElement;
export const query = new URLSearchParams(location.search);
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };
