const fs = require('fs');
try {
    const content = fs.readFileSync('temp_legacy_render_utf8.ts', 'utf8');
    console.log("File length: " + content.length);
    const lines = content.split('\n');
    console.log("Line count: " + lines.length);

    let found = false;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if ((line.includes('Leaf') || line.includes('drawTaiji') || line.includes('Ascension')) && line.length < 500) {
            console.log(`\n--- Match at line ${i} ---`);
            for (let j = Math.max(0, i - 10); j < Math.min(lines.length, i + 30); j++) {
                console.log(`${j}: ${lines[j].trim()}`);
            }
            found = true;
            if (found) break; // Just find the first/best match for now
        }
    }
} catch (e) { console.error(e); }
