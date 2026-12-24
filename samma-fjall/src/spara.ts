/* Det man har upptäckt sparas bara på den egna enheten. Platserna med egen sida skriver i samma bok som fjället. */
const NYCKEL = 'wilda-bok';
export function lasBok(): { har: string[]; nya: string[] } { try { const s = JSON.parse(localStorage.getItem(NYCKEL) ?? '{}') as { har?: string[]; nya?: string[] }; return { har: s.har ?? [], nya: s.nya ?? [] }; } catch { return { har: [], nya: [] }; } }
export function skrivBok(har: Iterable<string>, nya: Iterable<string>) { try { localStorage.setItem(NYCKEL, JSON.stringify({ har: [...har], nya: [...nya] })); } catch { /* får inte sparas */ } }
/** En ny upptäckt. */
export function upptack(k: string) { const { har, nya } = lasBok(); if (!har.includes(k)) skrivBok([...har, k], [...nya, k]); }
/* Uppdragen ute: djur och dagen då barnet gjorde det. Ett eget ställe, så att platserna som skriver i boken aldrig rör det. */
const UTE = 'wilda-ute';
export function lasUte(): Record<string, string> { try { const s: unknown = JSON.parse(localStorage.getItem(UTE) ?? '{}'); return s && typeof s === 'object' && !Array.isArray(s) ? s as Record<string, string> : {}; } catch { return {}; } }
export function gjortUte(d: string, ja: boolean) { const u = lasUte(); if (ja) u[d] = new Date().toISOString(); else delete u[d]; try { localStorage.setItem(UTE, JSON.stringify(u)); } catch { /* får inte sparas */ } }
export function tomUte() { try { localStorage.removeItem(UTE); } catch { /* får inte sparas */ } }
