import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Jimp, ResizeStrategy } from 'jimp';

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

const asPositiveInteger = (value, name) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`${name} must be a positive integer`);
    }
    return parsed;
};

const applyHardBlackKey = (image, threshold) => {
    image.scan((_x, _y, offset) => {
        const red = image.bitmap.data[offset];
        const green = image.bitmap.data[offset + 1];
        const blue = image.bitmap.data[offset + 2];
        const luma = red * 0.299 + green * 0.587 + blue * 0.114;
        image.bitmap.data[offset + 3] = luma <= threshold ? 0 : 255;
    });
};

const getAlphaBounds = (image) => {
    let minX = image.bitmap.width;
    let minY = image.bitmap.height;
    let maxX = -1;
    let maxY = -1;
    let pixels = 0;

    image.scan((x, y, offset) => {
        if (image.bitmap.data[offset + 3] === 0) return;
        pixels += 1;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
    });
    if (maxX < minX || maxY < minY) return null;
    return {
        x: minX,
        y: minY,
        width: maxX - minX + 1,
        height: maxY - minY + 1,
        pixels,
    };
};

const main = async () => {
    const args = parseArgs(process.argv.slice(2));
    const input = path.resolve(args.input);
    const outputDir = path.resolve(args['output-dir']);
    const cols = asPositiveInteger(args.cols, 'cols');
    const rows = asPositiveInteger(args.rows, 'rows');
    const cellSize = asPositiveInteger(args['cell-size'] || '256', 'cell-size');
    const targetLongSide = asPositiveInteger(args['target-long-side'] || '184', 'target-long-side');
    const blackThreshold = asPositiveInteger(args['black-threshold'] || '20', 'black-threshold');
    const prefix = args.prefix || 'material';
    const labels = (args.labels || '').split(',').map((label) => label.trim()).filter(Boolean);
    const frameCount = cols * rows;

    if (labels.length > 0 && labels.length !== frameCount) {
        throw new Error(`labels must contain exactly ${frameCount} comma-separated values`);
    }

    const source = await Jimp.read(input);
    const atlas = new Jimp({
        width: cols * cellSize,
        height: rows * cellSize,
        color: 0x00000000,
    });
    const frames = [];
    await mkdir(outputDir, { recursive: true });
    await copyFile(input, path.join(outputDir, 'raw-imagegen.png'));

    for (let frame = 0; frame < frameCount; frame += 1) {
        const column = frame % cols;
        const row = Math.floor(frame / cols);
        const x0 = Math.round(column * source.bitmap.width / cols);
        const x1 = Math.round((column + 1) * source.bitmap.width / cols);
        const y0 = Math.round(row * source.bitmap.height / rows);
        const y1 = Math.round((row + 1) * source.bitmap.height / rows);
        const cell = source.clone().crop({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
        applyHardBlackKey(cell, blackThreshold);
        const sourceBounds = getAlphaBounds(cell);
        if (!sourceBounds) throw new Error(`Frame ${frame} is empty after black key`);

        const subject = cell.clone().crop({
            x: sourceBounds.x,
            y: sourceBounds.y,
            w: sourceBounds.width,
            h: sourceBounds.height,
        });
        const scale = targetLongSide / Math.max(sourceBounds.width, sourceBounds.height);
        const width = Math.max(1, Math.round(sourceBounds.width * scale));
        const height = Math.max(1, Math.round(sourceBounds.height * scale));
        subject.resize({
            w: width,
            h: height,
            mode: ResizeStrategy.NEAREST_NEIGHBOR,
        });

        const outputCell = new Jimp({ width: cellSize, height: cellSize, color: 0x00000000 });
        const pasteX = Math.floor((cellSize - width) / 2);
        const pasteY = Math.floor((cellSize - height) / 2);
        outputCell.composite(subject, pasteX, pasteY);
        const outputBounds = getAlphaBounds(outputCell);
        if (!outputBounds) throw new Error(`Frame ${frame} became empty`);

        atlas.composite(outputCell, column * cellSize, row * cellSize);
        await outputCell.write(path.join(outputDir, `${prefix}-${frame + 1}.png`));
        const edgeTouch = outputBounds.x === 0
            || outputBounds.y === 0
            || outputBounds.x + outputBounds.width === cellSize
            || outputBounds.y + outputBounds.height === cellSize;
        frames.push({
            index: frame,
            label: labels[frame] || `${prefix}-${frame + 1}`,
            sourceBox: [x0, y0, x1 - x0, y1 - y0],
            sourceAlphaBbox: [
                sourceBounds.x,
                sourceBounds.y,
                sourceBounds.width,
                sourceBounds.height,
            ],
            alignedBbox: [
                outputBounds.x,
                outputBounds.y,
                outputBounds.width,
                outputBounds.height,
            ],
            edgeTouch,
            alphaMode: 'binary',
        });
    }

    await atlas.write(path.join(outputDir, 'sheet-transparent.png'));
    const edgeTouchFrames = frames.filter((frame) => frame.edgeTouch).map((frame) => frame.index);
    const metadata = {
        target: 'asset',
        mode: args.mode || 'material-grid',
        input,
        layout: { rows, cols, frames: frameCount },
        cellSize,
        blackKey: { threshold: blackThreshold, alpha: 'binary' },
        frames,
        qcSummary: {
            frameCount,
            validFrameCount: frames.length,
            edgeTouchFrames,
            binaryAlpha: true,
        },
    };
    await writeFile(
        path.join(outputDir, 'pipeline-meta.json'),
        `${JSON.stringify(metadata, null, 2)}\n`,
        'utf8',
    );
    if (edgeTouchFrames.length > 0) {
        throw new Error(`QC failed: edge touch in frames ${edgeTouchFrames.join(', ')}`);
    }
    process.stdout.write(`${JSON.stringify(metadata.qcSummary)}\n`);
};

main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
});
