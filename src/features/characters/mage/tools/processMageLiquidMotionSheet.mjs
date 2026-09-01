import { copyFile, mkdir, writeFile } from 'node:fs/promises';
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
    let nonTransparentPixels = 0;

    image.scan((x, y, offset) => {
        if (image.bitmap.data[offset + 3] === 0) return;
        nonTransparentPixels += 1;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
    });

    if (maxX < minX || maxY < minY) {
        return { bbox: null, nonTransparentPixels: 0 };
    }

    return {
        bbox: [minX, minY, maxX - minX + 1, maxY - minY + 1],
        nonTransparentPixels,
    };
};

const applySoftBlackKey = (image, hardThreshold, softThreshold) => {
    image.scan((_x, _y, offset) => {
        const red = image.bitmap.data[offset];
        const green = image.bitmap.data[offset + 1];
        const blue = image.bitmap.data[offset + 2];
        const sourceAlpha = image.bitmap.data[offset + 3];
        const peak = Math.max(red, green, blue);

        if (peak <= hardThreshold) {
            image.bitmap.data[offset + 3] = 0;
            return;
        }
        if (peak >= softThreshold) return;

        const keyedAlpha = Math.round(
            sourceAlpha * (peak - hardThreshold) / (softThreshold - hardThreshold),
        );
        image.bitmap.data[offset + 3] = Math.max(0, Math.min(255, keyedAlpha));
    });
};

const main = async () => {
    const args = parseArgs(process.argv.slice(2));
    const input = path.resolve(args.input);
    const outputDir = path.resolve(args['output-dir']);
    const prefix = args.prefix || 'frame';
    const sourceCols = asPositiveInteger(args['source-cols'], 'source-cols');
    const sourceRows = asPositiveInteger(args['source-rows'], 'source-rows');
    const outputCols = asPositiveInteger(args.cols || '5', 'cols');
    const outputRows = asPositiveInteger(args.rows || '6', 'rows');
    const cellSize = asPositiveInteger(args['cell-size'] || '256', 'cell-size');
    const durationMs = asPositiveInteger(args['duration-ms'] || '500', 'duration-ms');
    const hardThreshold = asPositiveInteger(args['hard-threshold'] || '18', 'hard-threshold');
    const softThreshold = asPositiveInteger(args['soft-threshold'] || '42', 'soft-threshold');
    const frameCount = sourceCols * sourceRows;

    if (frameCount !== outputCols * outputRows) {
        throw new Error(
            `Source has ${frameCount} frames but output layout requires ${outputCols * outputRows}`,
        );
    }
    if (frameCount !== 30 || outputCols !== 5 || outputRows !== 6) {
        throw new Error('Liquid Motion assets must be 30 frames in a 5x6 output grid');
    }
    if (softThreshold <= hardThreshold) {
        throw new Error('soft-threshold must be greater than hard-threshold');
    }

    const source = await Jimp.read(input);
    const output = new Jimp({
        width: outputCols * cellSize,
        height: outputRows * cellSize,
        color: 0x00000000,
    });
    const frames = [];

    await mkdir(outputDir, { recursive: true });
    await copyFile(input, path.join(outputDir, 'raw-imagegen.png'));

    for (let frameIndex = 0; frameIndex < frameCount; frameIndex += 1) {
        const sourceColumn = frameIndex % sourceCols;
        const sourceRow = Math.floor(frameIndex / sourceCols);
        const sourceX0 = Math.round(sourceColumn * source.bitmap.width / sourceCols);
        const sourceX1 = Math.round((sourceColumn + 1) * source.bitmap.width / sourceCols);
        const sourceY0 = Math.round(sourceRow * source.bitmap.height / sourceRows);
        const sourceY1 = Math.round((sourceRow + 1) * source.bitmap.height / sourceRows);
        const sourceWidth = Math.max(1, sourceX1 - sourceX0);
        const sourceHeight = Math.max(1, sourceY1 - sourceY0);
        const sourceFrame = source.clone().crop({
            x: sourceX0,
            y: sourceY0,
            w: sourceWidth,
            h: sourceHeight,
        });

        applySoftBlackKey(sourceFrame, hardThreshold, softThreshold);

        const scale = Math.min(cellSize / sourceWidth, cellSize / sourceHeight);
        const scaledWidth = Math.max(1, Math.round(sourceWidth * scale));
        const scaledHeight = Math.max(1, Math.round(sourceHeight * scale));
        sourceFrame.resize({ w: scaledWidth, h: scaledHeight });

        const cell = new Jimp({ width: cellSize, height: cellSize, color: 0x00000000 });
        const pasteX = Math.floor((cellSize - scaledWidth) / 2);
        const pasteY = Math.floor((cellSize - scaledHeight) / 2);
        cell.composite(sourceFrame, pasteX, pasteY);
        const alpha = getAlphaBounds(cell);

        const outputColumn = frameIndex % outputCols;
        const outputRow = Math.floor(frameIndex / outputCols);
        output.composite(cell, outputColumn * cellSize, outputRow * cellSize);

        const frameName = `${prefix}-${String(frameIndex + 1).padStart(2, '0')}.png`;
        await cell.write(path.join(outputDir, frameName));
        frames.push({
            index: frameIndex,
            sourceGrid: [sourceRow, sourceColumn],
            outputGrid: [outputRow, outputColumn],
            sourceBox: [sourceX0, sourceY0, sourceWidth, sourceHeight],
            alphaBbox: alpha.bbox,
            nonTransparentPixels: alpha.nonTransparentPixels,
            empty: alpha.bbox === null,
        });
    }

    await output.write(path.join(outputDir, 'sheet-transparent.png'));

    const emptyFrames = frames.filter((frame) => frame.empty).map((frame) => frame.index);
    const edgeTouchFrames = frames
        .filter((frame) => frame.alphaBbox && (
            frame.alphaBbox[0] === 0
            || frame.alphaBbox[1] === 0
            || frame.alphaBbox[0] + frame.alphaBbox[2] === cellSize
            || frame.alphaBbox[1] + frame.alphaBbox[3] === cellSize
        ))
        .map((frame) => frame.index);
    const metadata = {
        target: 'asset',
        mode: 'liquid-motion-30f',
        input,
        sourceLayout: { cols: sourceCols, rows: sourceRows, frames: frameCount },
        layout: { cols: outputCols, rows: outputRows, frames: frameCount },
        cellSize,
        durationMs,
        frameDurationMs: durationMs / frameCount,
        playback: 'once-linear',
        blackKey: { hardThreshold, softThreshold },
        frames,
        qcSummary: {
            validFrameCount: frameCount - emptyFrames.length,
            emptyFrames,
            edgeTouchFrames,
        },
    };
    await writeFile(
        path.join(outputDir, 'pipeline-meta.json'),
        `${JSON.stringify(metadata, null, 2)}\n`,
        'utf8',
    );

    if (emptyFrames.length > 0 || edgeTouchFrames.length > 0) {
        throw new Error(
            `QC failed: empty=${emptyFrames.join(',') || 'none'} edge=${edgeTouchFrames.join(',') || 'none'}`,
        );
    }

    process.stdout.write(`${JSON.stringify(metadata.qcSummary)}\n`);
};

main().catch((error) => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
});
