const { execSync } = require('child_process');

try {
    // 47882e3 is the commit we are interested in
    console.log("Reading git object...");
    const content = execSync('git show 47882e3:systems/renderSystem.ts', { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    console.log("Content length: " + content.length);
    const lines = content.split(/\r?\n/);
    console.log("Lines: " + lines.length);

    lines.forEach((line, i) => {
        if (line.includes('Leaf') || line.includes('Descent') || line.includes('Ascension')) {
            console.log(`\nMatch at ${i}: ${line.trim()}`);
            // Print context
            for (let j = Math.max(0, i - 5); j < Math.min(lines.length, i + 25); j++) {
                console.log(lines[j]);
            }
        }
    });

} catch (e) {
    console.error(e.message);
}
