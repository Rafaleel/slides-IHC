// Maps each slide `id` to its custom timeline/3D builder.
// Slides without an entry here automatically use the generic `data-s="N"` reveal timeline from `engine.js`.
import {
  buildCoverGL,
  buildContextoScan,
  buildRecomendacoesGL,
} from '../gl/ihc-scenes.js';

export const slideBuilders = {
  cover: buildCoverGL,
  contexto: buildContextoScan,
  recomendacoes: buildRecomendacoesGL,
};
