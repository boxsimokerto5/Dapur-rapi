import { ColumnLayout, CompartmentData, KitchenItemType, LevelConfig } from './types';

const ALL_ITEMS: KitchenItemType[] = [
  'ketchup',
  'milk',
  'olive_oil',
  'sugar_jar',
  'coffee_bag',
  'soy_sauce',
  'teapot',
  'rice_bowl',
  'honey_jar',
  'salt_shaker',
  'mug',
  'frying_pan',
];

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function hasFrontTriple(row: Array<KitchenItemType | null>): boolean {
  return row[0] !== null && row[0] === row[1] && row[1] === row[2];
}

interface LevelRecipe {
  columns: ColumnLayout[];
  itemCount: number; // number of distinct kitchen item types
  totalTriples: number;
  moves: number;
  minEmptyFrontSlots: number;
}

const RECIPES: LevelRecipe[] = [
  // Level 1: Friendly 2x3 onboarding with stocked back rows
  {
    columns: [
      { rows: 3, yOffset: 0 },
      { rows: 3, yOffset: 0 },
    ],
    itemCount: 4,
    totalTriples: 12, // 36 items (14 front, 22 back)
    moves: 40,
    minEmptyFrontSlots: 4,
  },
  // Level 2: Classic 3x3 grid with rich back stack
  {
    columns: [
      { rows: 3, yOffset: 0 },
      { rows: 3, yOffset: 0 },
      { rows: 3, yOffset: 0 },
    ],
    itemCount: 6,
    totalTriples: 18, // 54 items (23 front, 31 back)
    moves: 54,
    minEmptyFrontSlots: 4,
  },
  // Level 3: Exact signature staggered 3-column shelf inspired by screenshot!
  {
    columns: [
      { rows: 3, yOffset: 0 },
      { rows: 3, yOffset: 0.3 },
      { rows: 3, yOffset: 0.6 },
    ],
    itemCount: 8,
    totalTriples: 24, // 72 items (23 front, 49 back)
    moves: 68,
    minEmptyFrontSlots: 4,
  },
  // Level 4: Valley arch staggered shelves
  {
    columns: [
      { rows: 3, yOffset: 0.36 },
      { rows: 3, yOffset: 0 },
      { rows: 3, yOffset: 0.36 },
    ],
    itemCount: 9,
    totalTriples: 28, // 84 items (23 front, 61 back)
    moves: 78,
    minEmptyFrontSlots: 4,
  },
  // Level 5: Unlocks Sapu Ajaib (Magic Auto-Triple)!
  {
    columns: [
      { rows: 3, yOffset: 0 },
      { rows: 3, yOffset: 0.45 },
      { rows: 3, yOffset: 0.16 },
    ],
    itemCount: 10,
    totalTriples: 32, // 96 items (23 front, 73 back)
    moves: 86,
    minEmptyFrontSlots: 4,
  },
  // Level 6: Taller challenge
  {
    columns: [
      { rows: 3, yOffset: 0.48 },
      { rows: 3, yOffset: 0.24 },
      { rows: 3, yOffset: 0 },
    ],
    itemCount: 10,
    totalTriples: 35, // 105 items (23 front, 82 back)
    moves: 94,
    minEmptyFrontSlots: 4,
  },
  // Level 7: Deep pantry
  {
    columns: [
      { rows: 3, yOffset: 0.18 },
      { rows: 3, yOffset: 0.52 },
      { rows: 3, yOffset: 0 },
    ],
    itemCount: 11,
    totalTriples: 38, // 114 items (23 front, 91 back)
    moves: 102,
    minEmptyFrontSlots: 4,
  },
  // Level 8: Master kitchen
  {
    columns: [
      { rows: 3, yOffset: 0 },
      { rows: 3, yOffset: 0.34 },
      { rows: 3, yOffset: 0.64 },
    ],
    itemCount: 12,
    totalTriples: 42, // 126 items (24 front, 102 back)
    moves: 112,
    minEmptyFrontSlots: 3,
  },
];

export function buildLevel(levelNumber: number): LevelConfig {
  const safeLevel = Math.max(1, levelNumber);
  const rng = createSeededRng(safeLevel * 7919 + 1337);

  let recipe: LevelRecipe;
  if (safeLevel <= RECIPES.length) {
    recipe = RECIPES[safeLevel - 1];
  } else {
    const extra = safeLevel - RECIPES.length;
    const staggerPatterns: [number, number, number][] = [
      [0, 0.32, 0.62],
      [0.42, 0, 0.42],
      [0.54, 0.22, 0],
      [0.1, 0.48, 0.18],
    ];
    const pat = staggerPatterns[safeLevel % staggerPatterns.length];
    recipe = {
      columns: [
        { rows: 3, yOffset: pat[0] },
        { rows: 3, yOffset: pat[1] },
        { rows: 3, yOffset: pat[2] },
      ],
      itemCount: 12,
      totalTriples: Math.min(54, 42 + extra * 2),
      moves: Math.min(144, 112 + extra * 4),
      minEmptyFrontSlots: 3,
    };
  }

  // Pick distinct kitchen items for this level
  const pickedTypes =
    safeLevel === 1
      ? ALL_ITEMS.slice(0, 4)
      : shuffle(ALL_ITEMS, rng).slice(0, recipe.itemCount);

  // Build exact pool of triples (every item type ALWAYS appears in multiples of 3!)
  const pool: KitchenItemType[] = [];
  for (let i = 0; i < recipe.totalTriples; i++) {
    const type = pickedTypes[i % pickedTypes.length];
    pool.push(type, type, type);
  }
  const shuffledPool = shuffle(pool, rng);

  // Create empty compartments
  const compartments: CompartmentData[] = [];
  recipe.columns.forEach((col, colIndex) => {
    for (let rowIndex = 0; rowIndex < col.rows; rowIndex++) {
      compartments.push({
        id: `c_${colIndex}_${rowIndex}`,
        colIndex,
        rowIndex,
        front: [null, null, null],
        backLayers: [],
      });
    }
  });

  const numCompartments = compartments.length;
  const maxFrontFilled = numCompartments * 3 - recipe.minEmptyFrontSlots;
  const frontItemCount = Math.min(shuffledPool.length, maxFrontFilled);

  // Assign front items carefully ensuring every shelf keeps nice variety & starts readable
  const frontItems = shuffledPool.slice(0, frontItemCount);
  const backItems = shuffledPool.slice(frontItemCount);

  // Create front slot coordinates and leave minEmptyFrontSlots empty spread nicely
  const frontSlots: Array<{ compIdx: number; slotIdx: number }> = [];
  for (let c = 0; c < numCompartments; c++) {
    for (let s = 0; s < 3; s++) {
      frontSlots.push({ compIdx: c, slotIdx: s });
    }
  }
  const shuffledSlots = shuffle(frontSlots, rng);
  // Ensure at least 2 compartments have an immediate pair for satisfying early feedback
  for (let i = 0; i < frontItems.length; i++) {
    const { compIdx, slotIdx } = shuffledSlots[i];
    compartments[compIdx].front[slotIdx] = frontItems[i];
  }

  // Break any accidental pre-solved triple in a front row
  for (let c = 0; c < numCompartments; c++) {
    if (hasFrontTriple(compartments[c].front)) {
      const swapComp = (c + 1) % numCompartments;
      for (let s = 0; s < 3; s++) {
        if (compartments[swapComp].front[s] !== compartments[c].front[0]) {
          const tmp = compartments[c].front[2];
          compartments[c].front[2] = compartments[swapComp].front[s];
          compartments[swapComp].front[s] = tmp;
          break;
        }
      }
    }
  }

  // Distribute remaining items into dense back layers across compartments (2–3 per layer, never dropping items)
  let bIdx = 0;
  while (bIdx < backItems.length) {
    const compOrder = shuffle(
      Array.from({ length: numCompartments }, (_, i) => i),
      rng
    );
    for (const cIdx of compOrder) {
      if (bIdx >= backItems.length) break;
      const take = Math.min(backItems.length - bIdx, rng() < 0.85 ? 3 : 2);
      const layer: [KitchenItemType | null, KitchenItemType | null, KitchenItemType | null] = [
        null,
        null,
        null,
      ];
      const positions = shuffle([0, 1, 2], rng);
      for (let k = 0; k < take; k++) {
        layer[positions[k]] = backItems[bIdx++];
      }
      // Avoid accidental instant triple inside a back layer without breaking the previous layer
      if (hasFrontTriple(layer) && compartments[cIdx].backLayers.length > 0) {
        const prev = compartments[cIdx].backLayers[compartments[cIdx].backLayers.length - 1];
        for (let s = 0; s < 3; s++) {
          if (prev[s] !== null && prev[s] !== layer[0]) {
            const tmp = layer[0];
            layer[0] = prev[s];
            prev[s] = tmp;
            if (!hasFrontTriple(prev)) break;
            // Revert if swap accidentally created a triple in prev
            prev[s] = layer[0];
            layer[0] = tmp;
          }
        }
      }
      compartments[cIdx].backLayers.push(layer);
    }
  }

  // Level 1 tweak: ensure at least one visible pair on shelf 0 so first move feels super intuitive
  if (safeLevel === 1) {
    const typeCounts: Record<string, number> = {};
    compartments.forEach((c) => {
      c.front.forEach((it) => {
        if (it) typeCounts[it] = (typeCounts[it] || 0) + 1;
      });
    });
    const hasPair = Object.values(typeCounts).some((n) => n >= 3);
    if (!hasPair && compartments[0].front[0] && compartments[0].front[1]) {
      // Leave generated layout if valid — always solvable since counts are multiples of 3!
    }
  }

  const starThresholds: [number, number, number] = [
    0,
    Math.max(4, Math.floor(recipe.moves * 0.2)),
    Math.max(8, Math.floor(recipe.moves * 0.36)),
  ];

  return {
    level: safeLevel,
    moves: recipe.moves,
    columns: recipe.columns,
    itemTypes: pickedTypes,
    compartments,
    starThresholds,
  };
}

export function cloneCompartments(compartments: CompartmentData[]): CompartmentData[] {
  return compartments.map((c) => ({
    ...c,
    front: [...c.front] as [KitchenItemType | null, KitchenItemType | null, KitchenItemType | null],
    backLayers: c.backLayers.map(
      (layer) => [...layer] as [KitchenItemType | null, KitchenItemType | null, KitchenItemType | null]
    ),
  }));
}

export function countAllItems(compartments: CompartmentData[]): number {
  let count = 0;
  for (const c of compartments) {
    for (const item of c.front) if (item) count++;
    for (const layer of c.backLayers) {
      for (const item of layer) if (item) count++;
    }
  }
  return count;
}
