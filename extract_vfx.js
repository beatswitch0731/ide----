const { execSync } = require('child_process');

try {
    console.log("Fetching file content...");
    // Get content from git show
    const content = execSync('git show 47882e3:systems/renderSystem.ts', { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    console.log("Searching content...");
    const lines = content.split('\n');
    const context = 30; // 30 lines context

    let printedLines = new Set(); // Avoid duplicates

    lines.forEach((line, i) => {
        if (line.includes('Leaf') || line.includes('Spotlight') || line.includes('drawTaijiDescent')) {
            const start = Math.max(0, i - context);
            const end = Math.min(lines.length, i + context);

            console.log(`\n--- MATCH AT LINE ${i} (${line.trim()}) ---`);
            for (let j = start; j < end; j++) {
                if (!printedLines.has(j)) {
                    console.log(lines[j]);
                    printedLines.add(j);
                }
            }
        }
    });

} catch (e) {
    console.error("Error:", e.message);
}
