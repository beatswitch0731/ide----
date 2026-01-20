export const toxicTitanConfig = {
    id: 'toxic-titan',
    name: 'Toxic Titan',
    description: 'A mutated biochemical horror.',
    type: 'BOSS',

    // Stats
    baseStats: {
        health: 12000,
        damage: 150,
        defense: 50,
        speed: 2.5 // Slow
    },

    // Loot
    lootTable: [
        { itemId: 'bio_sample', chance: 0.5 },
        { itemId: 'titan_core', chance: 0.1 }
    ],

    // Visuals
    visuals: {
        scale: 1.5,
        shadowSize: 60
    },

    // Colors
    palette: {
        primary: '#a3e635', // Lime
        secondary: '#581c87', // Purple
        accent: '#39ff14' // Neon Green
    }
};
