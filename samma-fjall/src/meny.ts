import type * as THREE from 'three';
import type { Input } from './input';
import type { Sound } from './sound';
import type { Djur } from './varld';
import { Bok } from './bok';
import { Karta } from './karta';
import { utvag } from './ute';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const STYR = {
  orn: 'Dra med tummen för att svänga, stiga och dyka. Tryck till för att lyfta från marken.',
  rav: 'Dra lite för att smyga och långt för att springa. Tryck till för att hoppa.',
  lammel: 'Dra med tummen dit du vill springa. Följ de gyllene fröna. Tryck till för att pipa.',
};

/** Startmenyn och pausen. Örnen flyger bakom menyn. När man trycker Spela bär det av till djuret man har valt. */
export class Menu {
  paused = false; bok: Bok; karta: Karta; private on = false; private k = 1; private mute = false;
  constructor(public djur: Djur, private input: Input, private sound: Sound, private begin: (d: Djur) => void, byt: () => void, private still: boolean, private test: boolean) {
    if (test) this.k = 0;
    this.bok = new Bok(() => this.mute, o => { if (!this.paused) sound.pause(o); }); this.karta = new Karta(this.bok, still);
    let byts = false; const paus = $<HTMLDialogElement>('pausruta'), om = $<HTMLDialogElement>('omruta');
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-djur]')) b.onclick = () => this.pick(b.dataset.djur as Djur); this.pick(djur);
    try { this.mute = localStorage.getItem('wilda-tyst') === '1'; } catch { /* får inte sparas */ } this.quiet();
    for (const b of document.querySelectorAll<HTMLButtonElement>('.ljud')) b.onclick = () => { this.mute = !this.mute; try { localStorage.setItem('wilda-tyst', this.mute ? '1' : '0'); } catch { /* får inte sparas */ } this.quiet(); };
    for (const b of document.querySelectorAll<HTMLButtonElement>('.om')) b.onclick = () => om.showModal();
    for (const b of document.querySelectorAll<HTMLButtonElement>('.stang')) b.onclick = () => b.closest('dialog')!.close();
    $('spela').onclick = () => this.start(); $('marke').onclick = () => this.karta.hem(); $('paus').onclick = () => this.pause(paus);
    $('byt').onclick = () => { byts = true; paus.close(); byts = false; byt(); };
    paus.addEventListener('close', () => { this.paused = false; if (!byts) input.open = this.oppen; sound.pause(false); $('fjall').focus(); });
    addEventListener('keydown', e => {
      if (e.repeat || document.querySelector('dialog[open]')) return;
      if (document.body.classList.contains('hero')) { if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement !== $('upptack') && !(document.activeElement as HTMLElement)?.closest('button')) { e.preventDefault(); $('upptack').click(); } return; }
      if (this.karta.oppen) { if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement === document.body) { e.preventDefault(); this.karta.in(); } return; }
      if (!this.on && (e.code === 'Enter' || e.code === 'Space') && (document.activeElement === document.body || document.activeElement === $('fjall'))) { e.preventDefault(); this.start(); }
      else if (this.on && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); this.pause(paus); }
    });
    // mobiler kan låsa ljudet igen, till exempel efter ett samtal
    addEventListener('pointerup', () => { if (this.on) sound.start(); });
    document.addEventListener('visibilitychange', () => sound.pause(document.hidden || this.paused || this.bok.oppen));
  }
  /** Något ligger över hela bilden, så att fjället inte behöver ritas. */
  get tackt() { return this.karta.oppen || this.bok.oppen; }
  private start() { if (this.on || this.karta.oppen || document.body.classList.contains('hero') || !document.body.classList.contains('klar')) return; this.on = true; document.body.classList.add('igang'); this.begin(this.djur); $('fjall').focus(); }
  /** Menyn kommer tillbaka. sedda: djuren man har varit. */
  visa(sedda: Set<Djur>) { this.on = false; document.body.classList.remove('igang'); for (const b of document.querySelectorAll<HTMLElement>('[data-djur]')) b.classList.toggle('sedd', sedda.has(b.dataset.djur as Djur)); }
  /** När djurets berättelse är slut: ett nytt djur, hela fjället eller mer av samma. Utan argument stängs frågan. */
  val(har?: Djur, nasta?: Djur, sedda?: Set<Djur>, valt?: (v: Djur | 'meny' | 'mer') => void) {
    document.body.classList.toggle('val', !!har); this.fragar = !!har; const r = $('val'); r.inert = !har; if (!har || !valt) return; const klar = !nasta; $('valt').textContent = klar ? 'Du har varit alla tre!' : 'Vem vill du vara nu?'; $('valdjur').hidden = klar; $('helafjallet').hidden = !klar;
    for (const b of r.querySelectorAll<HTMLButtonElement>('[data-till]')) { const d = b.dataset.till as Djur; b.hidden = d === har; b.classList.toggle('nasta', d === nasta); b.classList.toggle('sedd', sedda!.has(d)); b.onclick = () => valt(d); }
    const ut = () => { r.querySelector('.utvag')?.remove(); const u = utvag(har, () => { this.bok.visa(har, true); $('bok').addEventListener('close', ut, { once: true }); }); if (u) $('valdjur').before(u); }; ut();
    $('helafjallet').onclick = () => valt('meny'); $('mer').onclick = () => { valt('mer'); $('fjall').focus(); }; (klar ? $('helafjallet') : r.querySelector<HTMLElement>('.nasta'))?.focus({ preventScroll: true });
  }
  private oppen = false;
  private pause(d: HTMLDialogElement) { if (this.paused || !this.on) return; this.paused = true; this.oppen = this.input.open; this.input.halt(); this.sound.pause(true); d.showModal(); }
  private quiet() { this.sound.quiet(this.mute); for (const b of document.querySelectorAll('.ljud')) { b.setAttribute('aria-pressed', String(!this.mute)); b.setAttribute('aria-label', this.mute ? 'Ljudet är av' : 'Ljudet är på'); } }
  /** Väljer vilket liv dagen börjar med. */
  private pick(d: Djur) { this.djur = d; this.nu(d); for (const b of document.querySelectorAll<HTMLButtonElement>('[data-djur]')) b.setAttribute('aria-pressed', String(b.dataset.djur === d)); }
  /** Djuret man är just nu. */
  nu(d: Djur) { $('styr').textContent = STYR[d]; }
  private fragar = false; private q = 0; /** Öppningsbilden syns, 0 till 1. */ hero = document.body.classList.contains('hero') ? 1 : 0;
  /** Före start står djuret bredvid menyn: ovanför på höjden, till höger på bredden. När frågan kommer glider djuret upp ovanför den. */
  frame(dt: number, c: THREE.PerspectiveCamera) {
    if (!this.on && !this.test) this.k = this.still ? 1 : 1 - (1 - this.k) * Math.exp(-1.2 * dt); else if (this.k) { this.k = this.still ? 0 : this.k * Math.exp(-2.2 * dt); if (this.k < .002) this.k = 0; }
    const f = this.fragar ? 1 : 0; this.q = this.still ? f : f + (this.q - f) * Math.exp(-2.6 * dt); if (Math.abs(this.q - f) < .002) this.q = f;
    const a = document.body.classList.contains('hero') ? 1 : 0; this.hero = this.still ? a : a + (this.hero - a) * Math.exp(-1.6 * dt); if (Math.abs(this.hero - a) < .002) this.hero = a; const m = this.k * (1 - this.hero);
    if (!m && !this.q && !this.hero) { if (c.view?.enabled) c.clearViewOffset(); return; }
    const w = innerWidth, h = innerHeight; if (w < h) c.setViewOffset(w, h, 0, h * (.09 * m + .17 * this.q - .075 * this.hero), w, h); else c.setViewOffset(w, h, -w * .2 * m, h * (.15 * this.q - .1 * this.hero), w, h);
  }
}
