/**
 * Save code: export and import all YoCapy progress without accounts.
 *
 * Format: `YOCAPY1-<base64url(deflate-raw(JSON))>-<checksum>`
 *  - Only known `yocapy_*` keys are exported and imported, so a code can
 *    never write arbitrary localStorage entries.
 *  - The FNV-1a checksum catches typos and truncated copy-paste.
 *  - The size is capped on import.
 *
 * Works in every modern browser and in Node 18+ (CompressionStream).
 */

export const SAVE_KEYS = [
  "yocapy_progress_v1",
  "yocapy_stickers_v1",
  "yocapy_farm_v1",
  "yocapy_town_v1",
  "yocapy_city_day_v1",
  "yocapy_daily_v1",
  "yocapy_festival_v1",
  "yocapy_wardrobe_v1",
  "yocapy_diploma_name_v1",
  "yocapy_lang_v1",
  "yocapy_muted_v1",
  "yocapy_autoread_v1",
  "yocapy_intro_seen_v1",
  "yocapy_mission1_intro_v1",
  "yocapy_mastery_v1",
] as const;

const PREFIX = "YOCAPY1";
const MAX_CODE_LENGTH = 200_000;
const MAX_JSON_BYTES = 1_000_000;

/** Minimal subset of the Storage interface, so tests can pass a Map-backed fake. */
export interface KV {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function fnv1a(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36).padStart(7, "0");
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function exportSaveCode(storage: KV): Promise<string> {
  const data: Record<string, string> = {};
  for (const k of SAVE_KEYS) {
    const v = storage.getItem(k);
    if (v !== null) data[k] = v;
  }
  const json = JSON.stringify({ v: 1, at: new Date().toISOString().slice(0, 10), data });
  const body = toBase64Url(await pipe(new TextEncoder().encode(json), new CompressionStream("deflate-raw")));
  return `${PREFIX}-${body}-${fnv1a(body)}`;
}

export type ImportResult =
  | { ok: true; restoredKeys: string[]; savedAt: string | null }
  | { ok: false; error: "format" | "checksum" | "too-large" | "corrupt" };

/** Parses and validates a code without touching storage. */
export async function decodeSaveCode(code: string): Promise<{ ok: true; data: Record<string, string>; savedAt: string | null } | Extract<ImportResult, { ok: false }>> {
  const clean = code.replace(/\s+/g, "");
  if (clean.length > MAX_CODE_LENGTH) return { ok: false, error: "too-large" };
  const m = clean.match(/^YOCAPY1-([A-Za-z0-9_-]+)-([0-9a-z]{7})$/);
  if (!m) return { ok: false, error: "format" };
  if (fnv1a(m[1]) !== m[2]) return { ok: false, error: "checksum" };
  try {
    const bytes = await pipe(fromBase64Url(m[1]), new DecompressionStream("deflate-raw"));
    if (bytes.length > MAX_JSON_BYTES) return { ok: false, error: "too-large" };
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (parsed?.v !== 1 || typeof parsed.data !== "object" || parsed.data === null) return { ok: false, error: "corrupt" };
    const data: Record<string, string> = {};
    for (const k of SAVE_KEYS) if (typeof parsed.data[k] === "string") data[k] = parsed.data[k];
    return { ok: true, data, savedAt: typeof parsed.at === "string" ? parsed.at : null };
  } catch {
    return { ok: false, error: "corrupt" };
  }
}

/**
 * Replaces the current progress with the code's contents. Keys missing from
 * the code are cleared, so the result is exactly the saved state. After a
 * successful import, reload the page so every module rereads storage.
 */
export async function importSaveCode(storage: KV, code: string): Promise<ImportResult> {
  const r = await decodeSaveCode(code);
  if (!r.ok) return r;
  for (const k of SAVE_KEYS) {
    if (k in r.data) storage.setItem(k, r.data[k]);
    else storage.removeItem(k);
  }
  return { ok: true, restoredKeys: Object.keys(r.data), savedAt: r.savedAt };
}
