export type KitchenItemType =
  | 'ketchup'
  | 'milk'
  | 'olive_oil'
  | 'sugar_jar'
  | 'coffee_bag'
  | 'soy_sauce'
  | 'teapot'
  | 'rice_bowl'
  | 'honey_jar'
  | 'salt_shaker'
  | 'mug'
  | 'frying_pan';

export interface KitchenItemMeta {
  type: KitchenItemType;
  label: string;
  color: number;
  accentColor: number;
}

export const KITCHEN_ITEMS: Record<KitchenItemType, KitchenItemMeta> = {
  ketchup: { type: 'ketchup', label: 'Saus Tomat', color: 0xe6392e, accentColor: 0xfff5e8 },
  milk: { type: 'milk', label: 'Botol Susu', color: 0xf7f8fc, accentColor: 0x3b82f6 },
  olive_oil: { type: 'olive_oil', label: 'Minyak Zaitun', color: 0x9cd326, accentColor: 0xd7b36a },
  sugar_jar: { type: 'sugar_jar', label: 'Toples Gula', color: 0xff8c24, accentColor: 0xfff8eb },
  coffee_bag: { type: 'coffee_bag', label: 'Bungkus Kopi', color: 0xf2b84b, accentColor: 0x5c341a },
  soy_sauce: { type: 'soy_sauce', label: 'Kecap Manis', color: 0x4d2318, accentColor: 0xfbbf24 },
  teapot: { type: 'teapot', label: 'Teko Keramik', color: 0x0ea5e9, accentColor: 0xfef3c7 },
  rice_bowl: { type: 'rice_bowl', label: 'Mangkuk Nasi', color: 0xf43f5e, accentColor: 0xffffff },
  honey_jar: { type: 'honey_jar', label: 'Toples Madu', color: 0xf59e0b, accentColor: 0xdc2626 },
  salt_shaker: { type: 'salt_shaker', label: 'Wadah Garam', color: 0xd8eef8, accentColor: 0xcbd5e1 },
  mug: { type: 'mug', label: 'Cangkir Mint', color: 0x10b981, accentColor: 0xfdf2f8 },
  frying_pan: { type: 'frying_pan', label: 'Wajan Telur', color: 0x374151, accentColor: 0xfacc15 },
};

export type GameScreen = 'TITLE' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER' | 'LEVEL_SELECT';

export type PowerUpMode = 'NONE' | 'HAMMER';

export interface CompartmentData {
  id: string;
  colIndex: number;
  rowIndex: number;
  front: [KitchenItemType | null, KitchenItemType | null, KitchenItemType | null];
  backLayers: Array<[KitchenItemType | null, KitchenItemType | null, KitchenItemType | null]>;
}

export interface ColumnLayout {
  rows: number;
  yOffset: number; // Vertical stagger in shelf row units (just like Goods Master Level 3!)
}

export interface LevelConfig {
  level: number;
  moves: number;
  columns: ColumnLayout[];
  itemTypes: KitchenItemType[];
  compartments: CompartmentData[];
  starThresholds: [number, number, number]; // min remaining moves for 1, 2, 3 stars
}

export interface PowerUpCounts {
  hammer: number;
  shuffle: number;
  magic: number;
}

export interface SavedProgress {
  highestUnlocked: number;
  currentLevel: number;
  stars: Record<number, number>;
  bestScore: number;
  muted: boolean;
  bgmMuted: boolean;
  hideGuideOnLaunch?: boolean;
  powerUps: PowerUpCounts;
}

export interface HudSnapshot {
  screen: GameScreen;
  level: number;
  movesLeft: number;
  maxMoves: number;
  score: number;
  remainingItems: number;
  totalItems: number;
  combo: number;
  canUndo: boolean;
  powerUpMode: PowerUpMode;
  boardFullNoMatch: boolean;
  earnedStars: number;
  lastMatchLabel: string | null;
  toastNonce: number;
  toastText: string | null;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMatchToast: (text: string, combo: number) => void;
  onVictory: (level: number, score: number, stars: number, movesLeft: number) => void;
  onGameOver: (level: number, score: number) => void;
  onPowerUpConsumed: (kind: 'hammer' | 'shuffle' | 'magic') => void;
}
