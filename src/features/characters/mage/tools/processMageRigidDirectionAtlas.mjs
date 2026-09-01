import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Jimp, ResizeStrategy } from 'jimp';

const DIRECTIONS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];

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

const applyHardBlackKey = (image, threshold) => {
    image.scan((_x, _y, offset) => {
        const red = image.bitmap.data[offset];
        const green = image.bitmap.data[offset + 1];
        const blue = image.bitmap.data[offset + 2];
        const luma = red * 0.299 + green * 0.587 + blue * 0.114;
        image.bitmap.data[offset + 3] = luma <= threshold ? 0 : 255;
    });
};

const cropCell = (source, column, row, cols, rows) => {
    const x0 = Math.round(column * source.bitmap.width / cols);
    const x1 = Math.round((column + 1) * source.bitmap.width / cols);
    const y0 = Math.round(row * source.bitmap.height / rows);
    const y1 = Math.round((row + 1) * source.bitmap.height / rows);
    return {
        image: source.clone().crop({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }),
        sourceBox: [x0, y0, x1 - x0, y1 - y0],
    };
};

const main = async () => {
    const args = parseArgs(process.argv.slice(2));
    const input = path.resolve(args.input);
    const outputDir = path.resolve(args['output-dir']);
    const cols = asPositiveInteger(args.cols || '4', 'cols');
    const rows = asPositiveInteger(args.rows || '2', 'rows');
    const cellSize = asPositiveInteger(args['cell-size'] || '256', 'cell-size');
    const targetLongSide = asPositiveInteger(args['target-long-side'] || '184', 'target-long-side');
    const blackThreshold = asPositiveInteger(args['black-threshold'] || '20', 'black-threshold');

    if (cols * rows !== DIRECTIONS.length || cols !== 4 || rows !== 2) {
        throw new Error('Rigid talisman atlases must be 4x2 with exactly eight directions');
    }
    if (targetLongSide >= cellSize - 16) {
        throw new Error('target-long-side must leave at least an 8px gutter on every side');
    }

    const source = await Jimp.read(input);
    const extracted = [];

    for (let frame = 0; frame < DIRECTIONS.length; frame += 1) {
        const column = frame % cols;
        const row = Math.floor(frame / cols);
        const cell = cropCell(source, column, row, cols, rows);
        applyHardBlackKey(cell.image, blackThreshold);
        const bounds = getAlphaBounds(cell.image);
        if (!bounds) throw new Error(`Direction ${DIRECTIONS[frame]} is empty after black key`);
        extracted.push({ ...cell, bounds });
    }

    // One shared source-to-output ratio preserves the authored foreshortening;
    // individual per-cell fitting would falsely inflate edge-on profiles.
    const maxSourceLongSide = Math.max(...extracted.map(({ bounds }) => (
        Math.max(bounds.width, bounds.height)
    )));
    const sharedScale = targetLongSide / maxSourceLongSide;
    const atlas = new Jimp({
        width: cols * cellSize,
        height: rows * cellSize,
        color: 0x00000000,
    });
    const frames = [];

    await mkdir(outputDir, { recursive: true });
    await copyFile(input, path.join(outputDir, 'raw-imagegen.png'));

    for (let frame = 0; frame < extracted.length; frame += 1) {
        const { image, bounds, sourceBox } = extracted[frame];
        const subject = image.clone().crop({
            x: bounds.x,
            y: bounds.y,
            w: bounds.width,
            h: bounds.height,
        });
        const width = Math.max(1, Math.round(bounds.width * sharedScale));
        const height = Math.max(1, Math.round(bounds.height * sharedScale));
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
        if (!outputBounds) throw new Error(`Direction ${DIRECTIONS[frame]} became empty`);

        const outputColumn = frame % cols;
        const outputRow = Math.floor(frame / cols);
        atlas.composite(outputCell, outputColumn * cellSize, outputRow * cellSize);
        await outputCell.write(path.join(outputDir, `talisman-${frame + 1}.png`));

        const edgeTouch = outputBounds.x === 0
            || outputBounds.y === 0
            || outputBounds.x + outputBounds.width === cellSize
            || outputBounds.y + outputBounds.height === cellSize;
        frames.push({
            index: frame,
            direction: DIRECTIONS[frame],
            sourceBox,
            sourceAlphaBbox: [bounds.x, bounds.y, bounds.width, bounds.height],
            alignedBbox: [
                outputBounds.x,
                outputBounds.y,
                outputBounds.width,
                outputBounds.height,
            ],
            longSide: Math.max(outputBounds.width, outputBounds.height),
            shortSide: Math.min(outputBounds.width, outputBounds.height),
            edgeTouch,
            alphaMode: 'binary',
        });
    }

    await atlas.write(path.join(outputDir, 'sheet-transparent.png'));
    const edgeTouchFrames = frames.filter((frame) => frame.edgeTouch).map((frame) => frame.index);
    const edgeProfileRatio = frames[2].shortSide / frames[0].shortSide;
    const reverseEdgeProfileRatio = frames[6].shortSide / frames[4].shortSide;
    const qcSummary = {
        frameCount: frames.length,
        validFrameCount: frames.length,
        edgeTouchFrames,
        sharedScale,
        maxSourceLongSide,
        targetLongSide,
        edgeProfileRatio,
        reverseEdgeProfileRatio,
        binaryAlpha: true,
    };
    const metadata = {
        target: 'asset',
        mode: 'rigid-talisman-8-direction',
        input,
        layout: { rows, cols, frames: DIRECTIONS.length },
        directionOrder: DIRECTIONS,
        cellSize,
        blackKey: { threshold: blackThreshold, alpha: 'binary' },
        frames,
        qcSummary,
    };
    await writeFile(
        path.join(outputDir, 'pipeline-meta.json'),
        `${JSON.stringify(metadata, null, 2)}\n`,
        'utf8',
    );

    if (edgeTouchFrames.length > 0) {
        throw new Error(`QC failed: edge touch in frames ${edgeTouchFrames.join(', ')}`);
    }
    if (edgeProfileRatio > 0.58 || reverseEdgeProfileRatio > 0.58) {
        throw new Error(
            `QC failed: edge-on views are not compressed enough (${edgeProfileRatio.toFixed(3)}, ${reverseEdgeProfileRatio.toFixed(3)})`,
        );
    }

    process.stdout.write(`${JSON.stringify(qcSummary)}\n`);
};

main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
});
