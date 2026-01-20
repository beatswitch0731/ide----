export const frostHeteromorphConfig = {
    id: 'frost-heteromorph',
    name: 'Frost Heteromorph',
    description: 'A glitch in reality, formed of ice and void.',
    type: 'BOSS',

    // Stats
    baseStats: {
        health: 9000,
        damage: 200,
        defense: 20,
        speed: 4.0 // Fast but floaty
    },

    // Loot
    lootTable: [
        { itemId: 'zero_point_energy', chance: 0.1 }
    ],

    // Visuals
    visuals: {
        scale: 1.2,
        shadowSize: 40
    },

    // Colors
    palette: {
        primary: '#3b82f6', // Blue
        secondary: '#06b6d4', // Cyan
        accent: '#ffffff' // White
    }
};
