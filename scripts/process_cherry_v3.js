
const lib = require('jimp');
const fs = require('fs');
const path = require('path');

let Jimp = lib;
if (lib.Jimp) Jimp = lib.Jimp;

const CWD = process.cwd();
const INPUT_PATH = path.join(CWD, 'scripts/temp_input.png');
const OUTPUT_PATH = path.join(CWD, 'public/assets/mapplants/CherryBlossom1_processed.png');

async function processImage() {
    try {
        console.log(`Reading buffer from: ${INPUT_PATH}`);
        const buffer = fs.readFileSync(INPUT_PATH);

        console.log('Decoding Jimp...');
        const image = await Jimp.read(buffer);
        const { width, height } = image.bitmap;
        console.log(`Image: ${width}x${height}`);

        // Simple Green/White removal
        image.scan(0, 0, width, height, function (x, y, idx) {
            const r = this.bitmap.data[idx + 0];
            const g = this.bitmap.data[idx + 1];
            const b = this.bitmap.data[idx + 2];

            // White
            if (r > 240 && g > 240 && b > 240) this.bitmap.data[idx + 3] = 0;
            // Green (approx)
            if (g > r + 40 && g > b + 40) this.bitmap.data[idx + 3] = 0;
        });

        // Alpha cleanup
        image.scan(0, 0, width, height, function (x, y, idx) {
            const a = this.bitmap.data[idx + 3];
            if (a < 200) this.bitmap.data[idx + 3] = 0;
        });

        console.log('Writing...');
        // Write to buffer then save (avoid path issues in Jimp write?)
        const outBuffer = await image.getBufferAsync(Jimp.MIME_PNG);
        fs.writeFileSync(OUTPUT_PATH, outBuffer);
        console.log('Success!');
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

processImage();
