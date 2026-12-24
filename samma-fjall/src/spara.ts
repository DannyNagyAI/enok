/* Det man har upptäckt sparas bara på den egna enheten. Platserna med egen sida skriver i samma bok som fjället. */
const NYCKEL = 'wilda-bok';
export function lasBok(): { har: string[]; nya: string[] } { try { const s = JSON.parse(localStorage.getItem(NYCKEL) ?? '{}') as { har?: string[]; nya?: string[] }; return { har: s.har ?? [], nya: s.nya ?? [] }; } catch { return { har: [], nya: [] }; } }
export function skrivBok(har: Iterable<string>, nya: Iterable<string>) { try { localStorage.setItem(NYCKEL, JSON.stringify({ har: [...har], nya: [...nya] })); } catch { /* får inte sparas */ } }
/** En ny upptäckt. */
export function upptack(k: string) { const { har, nya } = lasBok(); if (!har.includes(k)) skrivBok([...har, k], [...nya, k]); }
