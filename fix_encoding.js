const fs = require('fs');
try {
    // PowerShell > output is UTF-16LE with BOM usually
    const content = fs.readFileSync('temp_legacy_render.ts', 'utf16le');
    fs.writeFileSync('temp_legacy_render_utf8.ts', content, 'utf8');
    console.log("Converted " + content.length + " characters.");
} catch (e) {
    console.error(e);
}
