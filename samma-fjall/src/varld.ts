import * as THREE from 'three';
import { load, type Land, type Shared } from './data';
import { Eagle } from './eagle';
import { Flora } from './flora';
import { Input } from './input';
import { Quality } from './quality';
import { makeSky } from './sky';
import { Sound } from './sound';
import { Terrain } from './terrain';
import { Text } from './text';

/* Ett enda fjäll för alla tre djuren. Marken, himlen, ljuset och örnen är desamma, bara livet man lever byts. */
export type Djur = 'lammel' | 'rav' | 'orn';
/** Var kameran står, hur den är vriden och hur vid bilden är. */
export type Blick = { p: THREE.Vector3; q: THREE.Quaternion; fov: number };
/** Ett djurs berättelse. Den kan ligga färdigbyggd och vänta utan att synas. */
export interface Spel {
  djur: Djur; grupp: THREE.Group;
  /** Tar över bilden. Djuret finns på plats men väntar. */ in(): void;
  /** Rösten hälsar, och tummen styr. */ begin(): void;
  /** Lämnar bilden. Kvar är bara platsen, så som den ser ut utifrån. Kameran ställs där resan börjar. */ ut(): void;
  step(dt: number, real: number): void; draw(dt: number, snap?: boolean): void; ljud(dt: number): void;
  /** Saktar ner tiden ibland. */ takt(): number;
  /** Berättelsen är slut och man får välja vad som händer nu. */ klar(): boolean;
  /** Spela vidare som samma djur, fritt på fjället. */ mer(): void;
  /** Utsikten utanför dörren, om djuret börjar sin dag under jorden. */ dorr?: () => Blick;
  /** Går resan genom mörker när man lämnar djuret? */ under(): boolean;
}
export class Varld {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(58, 1, .8, 62000); terrain: Terrain; flora: Flora; eagle: Eagle; quality: Quality; input: Input; sound = new Sound(); text: Text;
  ute: THREE.Object3D[]; calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** Justerar kameran precis innan bilden ritas. */ efter: ((dt: number) => void) | null = null;
  /** Startmenyn flyttar bilden lite åt sidan. */ ram: (dt: number) => void = () => {};
  /** Startmenyn syns. */ menyn = true; /** Öppningsbilden med namnet syns, 0 till 1. */ hero = 0; /** Örnen är på väg in i öppningsbilden: 1 utanför bilden, 0 framme. */ entre = 0;
  private skap = new Map<string, unknown>();
  constructor(public r: THREE.WebGLRenderer, public land: Land, public shared: Shared, public sun: THREE.Vector3, public test: boolean, dpr: number) {
    const el = r.domElement; this.terrain = new Terrain(land, shared); this.flora = new Flora(shared); this.eagle = new Eagle(shared); this.input = new Input(el); this.text = new Text(document.getElementById('text')!);
    const sky = makeSky(shared); this.scene.add(this.terrain.mesh, sky, this.flora.group, this.eagle.mesh); this.scene.traverse(o => { o.matrixAutoUpdate = o === this.eagle.mesh; }); this.ute = [this.terrain.mesh, sky, this.flora.group];
    this.quality = new Quality(r, this.terrain, this.flora, dpr); const size = () => { this.quality.resize(); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  }
  /** Det tunga byggs en gång och sparas till nästa gång man är samma djur. */
  async en<T>(k: string, bygg: () => T | Promise<T>): Promise<T> { if (!this.skap.has(k)) this.skap.set(k, bygg()); return this.skap.get(k) as T; }
  /** Nollställer det som djuren delar. */
  ren() {
    for (const o of this.ute) o.visible = true; this.r.setClearColor(0xc99a82); this.sound.hush = 0; this.eagle.mesh.visible = false; (this.terrain.uni.uBird.value as THREE.Vector4).w = 0; (this.flora.uPath.value as THREE.Vector4).set(9e5, 9e5, 9e5 + 1, 9e5);
    this.quality.stall(); document.body.classList.remove('landat', 'lyfthjalp', 'dykhjalp');
  }
  blick(): Blick { return { p: this.camera.position.clone(), q: this.camera.quaternion.clone(), fov: this.camera.fov }; }
}
export async function skapa(sun: THREE.Vector3, test: boolean, dpr: number) {
  const canvas = document.getElementById('fjall') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0xc99a82);
  const { land, shared } = await load(r, sun, true); return new Varld(r, land, shared, sun, test, dpr);
}
