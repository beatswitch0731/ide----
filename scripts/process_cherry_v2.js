
const lib = require('jimp');
const fs = require('fs');
const path = require('path');

let Jimp = lib;
if (!Jimp.read && lib.default && lib.default.read) {
    console.log('Using lib.default');
    Jimp = lib.default;
} else if (!Jimp.read && lib.Jimp && lib.Jimp.read) {
    console.log('Using lib.Jimp');
    Jimp = lib.Jimp;
}
if (!Jimp.read) {
    console.error('Could not find Jimp.read! Keys:', Object.keys(lib));
    process.exit(1);
}

const CWD = process.cwd();
const INPUT_PATH = path.join(CWD, 'scripts/temp_input.png');
const OUTPUT_PATH = path.join(CWD, 'public/assets/mapplants/CherryBlossom1_processed.png');

async function processImage() {
    try {
        console.log(`Reading from: ${INPUT_PATH}`);
        const image = await Jimp.read(INPUT_PATH);
        const { width, height } = image.bitmap;
        console.log(`Image: ${width}x${height}`);

        // Process (Simple White/Green Removal)
        image.scan(0, 0, width, height, function (x, y, idx) {
            const r = this.bitmap.data[idx + 0];
            const g = this.bitmap.data[idx + 1];
            const b = this.bitmap.data[idx + 2];

            // Remove White/Light Gray
            if (r > 230 && g > 230 && b > 230) {
                this.bitmap.data[idx + 3] = 0;
            }
            // Aggressive generic Green screen (approx)
            else if (g > r + 30 && g > b + 30) {
                this.bitmap.data[idx + 3] = 0;
            }
        });

        // Halo Cleanup (Alpha fade)
        image.scan(0, 0, width, height, function (x, y, idx) {
            const a = this.bitmap.data[idx + 3];
            if (a < 220 && a > 0) this.bitmap.data[idx + 3] = 0; // Hard cutoff
        });

        await image.writeAsync(OUTPUT_PATH);
        console.log('Saved to:', OUTPUT_PATH);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

processImage();
