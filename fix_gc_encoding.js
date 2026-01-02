const fs = require('fs');
try {
    // Try reading as utf16le (PowerShell default) or just raw buffer
    let content;
    try {
        content = fs.readFileSync('temp_legacy_gamecanvas.tsx', 'utf16le');
    } catch (e) {
        content = fs.readFileSync('temp_legacy_gamecanvas.tsx').toString();
    }
    fs.writeFileSync('temp_legacy_gamecanvas_utf8.tsx', content, 'utf8');
} catch (e) {
    console.error(e);
}
