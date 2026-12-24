import { Prat } from '../prat';
import type { Sound } from '../sound';
import { ORD } from './ord';
export type { Replik } from './ord';
import type { Replik } from './ord';

const FIL = Object.fromEntries(Object.entries(import.meta.glob('../../skog-rost/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>).map(([k, v]) => [k.replace(/.*\/|\.mp3$/g, ''), v]));

export class Rost extends Prat<Replik> { constructor(ljud: Sound, box: HTMLElement, las: HTMLElement) { super(ljud, box, las, ORD, FIL, () => ljud.tjatter()); } }
