
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const Jimp = require('jimp');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INPUT_PATH = path.resolve(__dirname, '../public/assets/mapplants/可用资产库/skysword.png');
const OUTPUT_PATH = path.resolve(__dirname, '../public/assets/mapplants/可用资产库/skysword_cutout.png');

async function processImage() {
    try {
        console.log(`[START] Reading image from: ${INPUT_PATH}`);
        if (!fs.existsSync(INPUT_PATH)) {
            console.error(`[ERROR] Input file does not exist!`);
            process.exit(1);
        }

        const image = await Jimp.read(INPUT_PATH);
        console.log(`[INFO] Image loaded. Width: ${image.bitmap.width}, Height: ${image.bitmap.height}`);

        console.log('[INFO] Processing image (removing white background)...');
        image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x: number, y: number, idx: number) {
            const r = this.bitmap.data[idx + 0];
            const g = this.bitmap.data[idx + 1];
            const b = this.bitmap.data[idx + 2];

            if (r > 230 && g > 230 && b > 230) {
                this.bitmap.data[idx + 3] = 0;
            }
        });

        console.log(`[INFO] Writing to: ${OUTPUT_PATH}`);
        await image.writeAsync(OUTPUT_PATH);
        console.log(`[SUCCESS] Saved processed image.`);

        if (fs.existsSync(OUTPUT_PATH)) {
            console.log(`[VERIFY] File exists on disk.`);
        } else {
            console.log(`[ERROR] File missing after write!`);
        }

    } catch (err) {
        console.error('[ERROR] Exception:', err);
        process.exit(1);
    }
}

processImage();
