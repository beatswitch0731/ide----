const fs = require('fs');
try {
    const content = fs.readFileSync('temp_legacy_dragon.ts', 'utf16le'); // Try utf16le first
    fs.writeFileSync('temp_legacy_dragon_utf8.ts', content, 'utf8');
} catch (e) {
    console.log("UTF16 decode failed, trying raw copy/utf8 read");
    try {
        const content2 = fs.readFileSync('temp_legacy_dragon.ts');
        fs.writeFileSync('temp_legacy_dragon_utf8.ts', content2);
    } catch (e2) { console.error(e2); }
}
