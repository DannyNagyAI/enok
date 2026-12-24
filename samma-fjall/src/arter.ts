/* Djurens vetenskapliga namn och var de bor i spelet. Används i boken och på kartan. */
export const ARTER = {
  lammel: { latin: 'Lemmus lemmus', plats: 'fjall' }, rav: { latin: 'Vulpes lagopus', plats: 'fjall' }, orn: { latin: 'Aquila chrysaetos', plats: 'fjall' },
  ekorre: { latin: 'Sciurus vulgaris', plats: 'ekorre' }, bjorn: { latin: 'Ursus arctos', plats: 'bjorn' }, utter: { latin: 'Lutra lutra', plats: 'utter' }, lax: { latin: 'Salmo salar', plats: 'lax' },
} as const;
/** Platsens namn och breddgrad, som i en atlas. */
export const ORT = { fjall: 'Helags, 62,9° N', ekorre: 'Ljungdalen, 62,9° N', bjorn: 'Sonfjället, 62,3° N', utter: 'Skuleskogen, 63,1° N', lax: 'Jockfall, 66,7° N' } as const;
