const { execSync } = require('child_process');
const fs = require('fs');

try {
    const output = execSync('git show HEAD:src/features/characters/swordsman/SwordsmanSkillRenderer.ts', { encoding: 'utf8' });

    // Find renderSpiritBladeProjectile
    const funcStart = output.indexOf('export const renderSpiritBladeProjectile');
    if (funcStart === -1) {
        console.log('Function not found');
        process.exit(1);
    }

    // Extract a chunk around it
    const chunk = output.substring(funcStart, funcStart + 5000);
    console.log(chunk);
} catch (e) {
    console.error(e);
}
