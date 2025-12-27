
const Jimp = require('jimp');
const path = require('path');
const fs = require('fs');

// Use current working directory (e:\6e\ide开发版本)
const CWD = process.cwd();
const INPUT_PATH = path.join(CWD, 'scripts/temp_input.png');
const OUTPUT_PATH = path.join(CWD, 'public/assets/mapplants/CherryBlossom1_processed.png');

console.log(`CWD: ${CWD}`);
console.log(`Input Path: ${INPUT_PATH}`);
console.log(`Output Path: ${OUTPUT_PATH}`);

async function processImage() {
    try {
        if (!fs.existsSync(INPUT_PATH)) {
            console.error('ERROR: Input file does not exist!');
            process.exit(1);
        }

        console.log('Reading image...');
        const image = await Jimp.read(INPUT_PATH);
        const { width, height } = image.bitmap;

        console.log(`Image loaded: ${width}x${height}`);

        // 1. Identify Background Color (Top-Left)
        // const bgHex = image.getPixelColor(10, 10); // Sample a bit inside
        // const bgRGBA = Jimp.intToRGBA(bgHex);
        // console.log(`Detected background color: ${JSON.stringify(bgRGBA)}`);

        // Hardcode "White/Light" or "Green" removal if auto-detection is flaky
        // Assuming white background based on "cherry blossom" asset norms usually

        image.scan(0, 0, width, height, function (x, y, idx) {
            const r = this.bitmap.data[idx + 0];
            const g = this.bitmap.data[idx + 1];
            const b = this.bitmap.data[idx + 2];

            // Logic: Remove White/Light Gray Background
            // If pixel is very bright ( > 240, 240, 240), remove it
            if (r > 240 && g > 240 && b > 240) {
                this.bitmap.data[idx + 3] = 0;
            }
            // Logic: Remove that specific "Green" background if it exists (approx 68, 114, 76 based on memory of other assets?)
            // Just using a generic "Is it Green?" check
            else if (g > r + 20 && g > b + 20 && g < 180) { // Green screen-ish
                // this.bitmap.data[idx + 3] = 0; // Dangerous if leaves are green
            }
            // Logic: Remove "Magic Pink" (255, 0, 255) often used
            else if (r === 255 && g === 0 && b === 255) {
                this.bitmap.data[idx + 3] = 0;
            }
        });

        // Aggressive Alpha Cleanup (Halo Removal)
        // If alpha is low, kill it
        image.scan(0, 0, width, height, function (x, y, idx) {
            const a = this.bitmap.data[idx + 3];
            if (a < 200 && a > 0) {
                this.bitmap.data[idx + 3] = 0;
            }
        });

        console.log('Writing output...');
        await image.writeAsync(OUTPUT_PATH);
        console.log('Success!');

    } catch (error) {
        console.error('FATAL ERROR:', error);
        process.exit(1);
    }
}

processImage();
