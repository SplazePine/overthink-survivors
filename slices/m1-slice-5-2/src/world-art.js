// Slice 5.1: the PAINTED WORLD (R2 style, floor-B value range, picked by Splaze on card t385s1479). VISUAL ONLY: images never touch game state.
// 3 rooms (Cold Room / Hanging Hall / Butcher's Block): a 16:9 wall backdrop + a floor painted to the exact 9 x 6 board; 4 painted cutouts that code moves and squashes.
// Each path is a plain string literal so Build and Export inlines it as a data: URL (index.html stays self-contained).
// Sources: ../art-source/raw/*.jpg + the step-1 samples; re-pack with: cd ../art-source && python3 prep_world.py
export const WORLD_ART_SRC = {
  "floor-1": "./art/world/floor-1.webp",
  "floor-2": "./art/world/floor-2.webp",
  "floor-3": "./art/world/floor-3.webp",
  "walls-1": "./art/world/walls-1.webp",
  "walls-2": "./art/world/walls-2.webp",
  "walls-3": "./art/world/walls-3.webp",
  "butcher": "./art/world/cut-butcher.webp",
  "mouse": "./art/world/cut-mouse.webp",
  "sausage": "./art/world/cut-sausage.webp",
  "shadow": "./art/world/cut-shadow.webp",
};
export default WORLD_ART_SRC;
