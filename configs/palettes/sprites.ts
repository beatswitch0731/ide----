/**
 * Sprite Palettes
 * 精灵调色板配置
 */

export const SPRITE_PALETTES = {
    MAGE: {
        OUTLINE: '#1e3a8a', // Deep Blue Outline
        ROBE_DARK: '#172554', // Darker Blue
        ROBE_BASE: '#1d4ed8', // Royal Blue
        ROBE_LIGHT: '#60a5fa', // Sky Blue
        SKIN: '#ffe4c4',
        HAIR_DARK: '#0f172a', // Ink Black
        HAIR_LIGHT: '#334155',
        ACCENT: '#fbbf24', // Gold Talismans
        RUNE: '#ef4444' // Cinnabar Red Runes
    },
    SAMURAI: {
        OUTLINE: '#022c22',
        ROBE_DARK: '#0f766e', // Dark Teal
        ROBE_BASE: '#14b8a6', // Teal Base
        ROBE_INNER: '#ffffff', // Clean White Inner
        ACCENT: '#facc15', // Gold Trim
        HAIR: '#1a1a1a', // Black Hair
        SKIN: '#ffe4c4', // Fair Skin (Bisque)
        GOURD: '#a3e635', // Yellow-Green/Chartreuse for high contrast vs Teal
        SWORD: '#475569', // Slate Sword
        SWORD_HILT: '#b45309' // Wood Hilt
    },
    GUNNER: {
        // Cowboy Palette
        OUTLINE: '#271c19',
        HAT_DARK: '#3f2c20',
        HAT_BASE: '#6d4c41',
        HAT_LIGHT: '#8d6e63',
        COAT_DARK: '#3e2723',
        COAT_BASE: '#5d4037', // Brown Duster
        SHIRT: '#ffedd5', // Off-white/Cream
        SCARF: '#dc2626', // Red
        PANTS: '#1e3a8a', // Dark Blue Jeans
        BELT: '#271c19',
        BADGE: '#fbbf24', // Gold Star
        BOOTS: '#271c19',
        SKIN: '#fde047',
        HAIR: '#1a1a1a',
        GUN_METAL: '#cbd5e1', // Silver
        GUN_HANDLE: '#3f2c20'
    },

    // ENEMIES
    ENEMY_BASIC: { OUTLINE: '#271c19', BODY_DARK: '#5d4037', BODY_BASE: '#8d6e63', BODY_LIGHT: '#d7ccc8', BAND_DARK: '#1e3a8a', BAND_LIGHT: '#60a5fa', SPIKE: '#ffcc80' },

    // New: Ranged Enemy (Greenish/Hunter)
    ENEMY_SHOOTER: {
        OUTLINE: '#022c22',
        BODY_DARK: '#14532d',
        BODY_BASE: '#166534',
        BODY_LIGHT: '#4ade80',
        HOOD_DARK: '#064e3b',
        HOOD_LIGHT: '#22c55e',
        WEAPON: '#78350f'
    },

    // New: Tank Enemy (Armored/Grey)
    ENEMY_TANK: {
        OUTLINE: '#0f172a',
        BODY_DARK: '#1e293b',
        BODY_BASE: '#334155',
        BODY_LIGHT: '#64748b',
        SHIELD_DARK: '#334155',
        SHIELD_BASE: '#475569',
        SHIELD_LIGHT: '#94a3b8',
        GLOW: '#ef4444' // Red eye
    },

    // Ice Variations
    ENEMY_ICE: { OUTLINE: '#1e3a8a', BODY_DARK: '#1e40af', BODY_BASE: '#3b82f6', BODY_LIGHT: '#93c5fd', BAND_DARK: '#1e293b', BAND_LIGHT: '#64748b', SPIKE: '#e0f2fe' },
    BOSS_GRASS: { OUTLINE: '#022c22', DARK: '#14532d', BASE: '#166534', LIGHT: '#22c55e', ACCENT: '#fcd34d' },
    BOSS_ICE: { OUTLINE: '#0c4a6e', DARK: '#0369a1', BASE: '#0ea5e9', LIGHT: '#7dd3fc', ACCENT: '#f0f9ff' },
};
