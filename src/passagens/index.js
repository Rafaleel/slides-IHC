// Registry of custom slide-to-slide transitions.
// Add a key matching the arrival slide's `id` (e.g. `scene: { preparar, duracao, assenta }`).
// Only triggered between neighboring slides when WebGL is active and the source step has landed.
const REGISTRO = {};

export function passagem(anterior, proximo, sentido) {
  const alvo = sentido > 0 ? proximo : anterior;
  return REGISTRO[alvo?.id] || null;
}
