import type * as THREE from 'three';
import type { Input } from './input';
import type { Sound } from './sound';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type Djur = 'orn' | 'rav' | 'lammel';
const STYR = {
  orn: 'Dra med tummen för att svänga, stiga och dyka. Tryck till för att lyfta från marken.',
  rav: 'Dra lite för att smyga och långt för att springa. Tryck till för att hoppa.',
  lammel: 'Dra med tummen dit du vill springa. Följ de gyllene fröna. Tryck till för att pipa.',
};

/** Startmenyn och pausen. Djuret man väljer syns direkt bakom menyn, i sin egen värld. */
export class Menu {
  paused = false; private on = false; private k = 1; private mute = false;
  constructor(private djur: Djur, private input: Input, private sound: Sound, private begin: () => void, private still: boolean, test: boolean) {
    if (test) this.k = 0;
    const paus = $<HTMLDialogElement>('pausruta'), om = $<HTMLDialogElement>('omruta'); $('styr').textContent = STYR[djur];
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-djur]')) { b.setAttribute('aria-pressed', String(b.dataset.djur === djur)); b.onclick = () => this.pick(b.dataset.djur as Djur); }
    try { this.mute = localStorage.getItem('wilda-tyst') === '1'; } catch { /* får inte sparas */ } this.quiet();
    for (const b of document.querySelectorAll<HTMLButtonElement>('.ljud')) b.onclick = () => { this.mute = !this.mute; try { localStorage.setItem('wilda-tyst', this.mute ? '1' : '0'); } catch { /* får inte sparas */ } this.quiet(); };
    for (const b of document.querySelectorAll<HTMLButtonElement>('.om')) b.onclick = () => om.showModal();
    for (const b of document.querySelectorAll<HTMLButtonElement>('.stang')) b.onclick = () => b.closest('dialog')!.close();
    $('spela').onclick = () => this.start(); $('paus').onclick = () => this.pause(paus);
    $('byt').onclick = () => { document.querySelector<HTMLDialogElement>('dialog[open]')?.close(); this.paused = true; document.body.classList.add('bort'); setTimeout(() => location.reload(), still ? 0 : 380); };
    paus.addEventListener('close', () => { this.paused = false; input.open = true; sound.pause(false); $('fjall').focus(); });
    addEventListener('keydown', e => {
      if (e.repeat || document.querySelector('dialog[open]')) return;
      if (!this.on && (e.code === 'Enter' || e.code === 'Space') && (document.activeElement === document.body || document.activeElement === $('fjall'))) { e.preventDefault(); this.start(); }
      else if (this.on && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); this.pause(paus); }
    });
    // mobiler kan låsa ljudet igen, till exempel efter ett samtal
    addEventListener('pointerup', () => { if (this.on) sound.start(); });
    document.addEventListener('visibilitychange', () => sound.pause(document.hidden || this.paused));
  }
  private start() { if (this.on || !document.body.classList.contains('klar')) return; this.on = true; this.begin(); $('fjall').focus(); }
  private pause(d: HTMLDialogElement) { if (this.paused || !this.on) return; this.paused = true; this.input.halt(); this.sound.pause(true); d.showModal(); }
  private quiet() { this.sound.quiet(this.mute); for (const b of document.querySelectorAll('.ljud')) { b.setAttribute('aria-pressed', String(!this.mute)); b.setAttribute('aria-label', this.mute ? 'Ljudet är av' : 'Ljudet är på'); } }
  /** Det andra djuret har en egen värld, som laddas om bakom menyn. Filerna finns redan i webbläsaren. */
  private pick(d: Djur) {
    if (d === this.djur) return; for (const b of document.querySelectorAll<HTMLButtonElement>('[data-djur]')) b.setAttribute('aria-pressed', String(b.dataset.djur === d)); $('meny').classList.add('byter');
    const u = new URL(location.href); u.searchParams.delete('rav'); u.searchParams.delete('lammel'); u.hash = d === 'orn' ? '' : d; history.replaceState(null, '', u); document.body.classList.add('bort'); setTimeout(() => location.reload(), this.still ? 0 : 380);
  }
  /** Före start står djuret bredvid menyn: ovanför på höjden, till höger på bredden. */
  frame(dt: number, c: THREE.PerspectiveCamera) {
    if (!this.k) return; if (this.on) this.k = this.still ? 0 : this.k * Math.exp(-2.2 * dt); if (this.k < .002) { this.k = 0; c.clearViewOffset(); return; }
    const w = innerWidth, h = innerHeight; if (w < h) c.setViewOffset(w, h, 0, h * .09 * this.k, w, h); else c.setViewOffset(w, h, -w * .2 * this.k, 0, w, h);
  }
}
