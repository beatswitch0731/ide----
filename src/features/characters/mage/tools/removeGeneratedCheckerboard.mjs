import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { Jimp } from 'jimp';

const parseArgs = (argv) => {
    const values = {};
    for (let index = 0; index < argv.length; index += 2) {
        const key = argv[index];
        const value = argv[index + 1];
        if (!key?.startsWith('--') || value === undefined) {
            throw new Error(`Invalid argument near ${key || '<end>'}`);
        }
        values[key.slice(2)] = value;
    }
    return values;
};

const main = async () => {
    const args = parseArgs(process.argv.slice(2));
    const input = path.resolve(args.input);
    const output = path.resolve(args.output);
    const lumaThreshold = Number.parseInt(args['luma-threshold'] || '232', 10);
    const chromaThreshold = Number.parseInt(args['chroma-threshold'] || '18', 10);
    const removeEnclosed = args['remove-enclosed'] === 'true';
    const image = await Jimp.read(input);
    const { width, height, data } = image.bitmap;
    const visited = new Uint8Array(width * height);
    const queue = new Int32Array(width * height);
    let head = 0;
    let tail = 0;

    const isBackgroundCandidate = (index) => {
        const offset = index * 4;
        if (data[offset + 3] === 0) return true;
        const red = data[offset];
        const green = data[offset + 1];
        const blue = data[offset + 2];
        const luma = red * 0.299 + green * 0.587 + blue * 0.114;
        const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
        return luma >= lumaThreshold && chroma <= chromaThreshold;
    };

    const enqueue = (index) => {
        if (visited[index] || !isBackgroundCandidate(index)) return;
        visited[index] = 1;
        queue[tail] = index;
        tail += 1;
    };

    for (let x = 0; x < width; x += 1) {
        enqueue(x);
        enqueue((height - 1) * width + x);
    }
    for (let y = 0; y < height; y += 1) {
        enqueue(y * width);
        enqueue(y * width + width - 1);
    }

    while (head < tail) {
        const index = queue[head];
        head += 1;
        const x = index % width;
        const y = Math.floor(index / width);
        if (x > 0) enqueue(index - 1);
        if (x + 1 < width) enqueue(index + 1);
        if (y > 0) enqueue(index - width);
        if (y + 1 < height) enqueue(index + width);
    }

    let removedPixels = 0;
    for (let index = 0; index < visited.length; index += 1) {
        if (!visited[index] && !(removeEnclosed && isBackgroundCandidate(index))) continue;
        const offset = index * 4;
        data[offset] = 0;
        data[offset + 1] = 0;
        data[offset + 2] = 0;
        data[offset + 3] = 0;
        removedPixels += 1;
    }

    await mkdir(path.dirname(output), { recursive: true });
    await image.write(output);
    process.stdout.write(`${JSON.stringify({ width, height, removedPixels })}\n`);
};

main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
});
