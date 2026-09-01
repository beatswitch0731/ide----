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

const asNonNegativeInteger = (value, name) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed < 0) {
        throw new Error(`${name} must be a non-negative integer`);
    }
    return parsed;
};

const asUnitNumber = (value, name) => {
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1) {
        throw new Error(`${name} must be greater than 0 and at most 1`);
    }
    return parsed;
};

const parseBoundaries = (value, expectedCount, name) => {
    if (!value) return null;
    const boundaries = value.split(',').map((entry) => Number.parseInt(entry.trim(), 10));
    if (boundaries.length !== expectedCount
        || boundaries.some((entry) => !Number.isInteger(entry) || entry < 0)
        || boundaries.some((entry, index) => index > 0 && entry <= boundaries[index - 1])) {
        throw new Error(`${name} must contain ${expectedCount} strictly increasing integers`);
    }
    return boundaries;
};

const applyHardBlackKey = (image, threshold) => {
    image.scan((_x, _y, offset) => {
        const peak = Math.max(
            image.bitmap.data[offset],
            image.bitmap.data[offset + 1],
            image.bitmap.data[offset + 2],
        );
        image.bitmap.data[offset + 3] = peak <= threshold ? 0 : 255;
    });
};

const forceBinaryAlpha = (image) => {
    image.scan((_x, _y, offset) => {
        image.bitmap.data[offset + 3] = image.bitmap.data[offset + 3] >= 128 ? 255 : 0;
    });
};

const alignVisibleContent = (image, alignX, alignY, gutter) => {
    if (alignX === 'preserve' && alignY === 'preserve') return image;
    const bounds = getAlphaBounds(image);
    if (!bounds) return image;
    const subject = image.clone().crop({
        x: bounds.x,
        y: bounds.y,
        w: bounds.width,
        h: bounds.height,
    });
    const pasteX = alignX === 'center'
        ? Math.round((image.bitmap.width - bounds.width) / 2)
        : bounds.x;
    const pasteY = alignY === 'center'
        ? Math.round((image.bitmap.height - bounds.height) / 2)
        : alignY === 'bottom'
            ? image.bitmap.height - gutter - bounds.height
            : bounds.y;
    const aligned = new Jimp({
        width: image.bitmap.width,
        height: image.bitmap.height,
        color: 0x00000000,
    });
    aligned.composite(subject, pasteX, pasteY);
    return aligned;
};

const keepLargestConnectedComponent = (image) => {
    const { width, height, data } = image.bitmap;
    const visited = new Uint8Array(width * height);
    let largest = [];
    const neighbours = [
        [-1, -1], [0, -1], [1, -1],
        [-1, 0], [1, 0],
        [-1, 1], [0, 1], [1, 1],
    ];

    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const start = y * width + x;
            if (visited[start] || data[start * 4 + 3] === 0) continue;
            const component = [];
            const queue = [start];
            visited[start] = 1;
            for (let cursor = 0; cursor < queue.length; cursor += 1) {
                const index = queue[cursor];
                component.push(index);
                const currentX = index % width;
                const currentY = Math.floor(index / width);
                for (const [offsetX, offsetY] of neighbours) {
                    const nextX = currentX + offsetX;
                    const nextY = currentY + offsetY;
                    if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue;
                    const next = nextY * width + nextX;
                    if (visited[next] || data[next * 4 + 3] === 0) continue;
                    visited[next] = 1;
                    queue.push(next);
                }
            }
            if (component.length > largest.length) largest = component;
        }
    }

    const keep = new Uint8Array(width * height);
    for (const index of largest) keep[index] = 1;
    for (let index = 0; index < width * height; index += 1) {
        if (!keep[index]) data[index * 4 + 3] = 0;
    }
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
    const blackThreshold = asPositiveInteger(args['black-threshold'] || '12', 'black-threshold');
    const blackKeyEnabled = args['black-key'] !== 'false';
    const contentScale = asUnitNumber(args['content-scale'] || '0.88', 'content-scale');
    const paletteColors = args['palette-colors']
        ? asPositiveInteger(args['palette-colors'], 'palette-colors')
        : null;
    if (paletteColors && (paletteColors < 2 || paletteColors > 256)) {
        throw new Error('palette-colors must be between 2 and 256');
    }
    const alignX = args['align-x'] || 'preserve';
    const alignY = args['align-y'] || 'preserve';
    const alignmentGutter = asNonNegativeInteger(
        args['alignment-gutter'] || '0',
        'alignment-gutter',
    );
    if (!['preserve', 'center'].includes(alignX)) {
        throw new Error('align-x must be preserve or center');
    }
    if (!['preserve', 'center', 'bottom'].includes(alignY)) {
        throw new Error('align-y must be preserve, center or bottom');
    }
    const trimSource = args['trim-source'] !== 'false';
    const keepLargestComponent = args['keep-largest-component'] === 'true';
    const fitContent = args['fit-content'] === 'true';
    const prefix = args.prefix || 'frame';
    const labels = (args.labels || '').split(',').map((label) => label.trim()).filter(Boolean);
    const frameCount = cols * rows;
    const columnBoundaries = parseBoundaries(
        args['column-boundaries'],
        cols + 1,
        'column-boundaries',
    );
    const rowBoundaries = parseBoundaries(
        args['row-boundaries'],
        rows + 1,
        'row-boundaries',
    );

    if (labels.length > 0 && labels.length !== frameCount) {
        throw new Error(`labels must contain exactly ${frameCount} comma-separated values`);
    }

    const source = await Jimp.read(input);
    if (columnBoundaries && columnBoundaries[columnBoundaries.length - 1] > source.bitmap.width) {
        throw new Error('column-boundaries exceed source width');
    }
    if (rowBoundaries && rowBoundaries[rowBoundaries.length - 1] > source.bitmap.height) {
        throw new Error('row-boundaries exceed source height');
    }
    const keyedSource = source.clone();
    if (blackKeyEnabled) applyHardBlackKey(keyedSource, blackThreshold);
    else forceBinaryAlpha(keyedSource);
    const sourceContentBounds = getAlphaBounds(keyedSource);
    if (!sourceContentBounds) throw new Error('Source is empty after black key');
    const sourceFrame = trimSource
        ? {
            x: sourceContentBounds.x,
            y: sourceContentBounds.y,
            width: sourceContentBounds.width,
            height: sourceContentBounds.height,
        }
        : { x: 0, y: 0, width: source.bitmap.width, height: source.bitmap.height };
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
        const sourceX0 = columnBoundaries
            ? columnBoundaries[column]
            : sourceFrame.x + Math.round(column * sourceFrame.width / cols);
        const sourceX1 = columnBoundaries
            ? columnBoundaries[column + 1]
            : sourceFrame.x + Math.round((column + 1) * sourceFrame.width / cols);
        const sourceY0 = rowBoundaries
            ? rowBoundaries[row]
            : sourceFrame.y + Math.round(row * sourceFrame.height / rows);
        const sourceY1 = rowBoundaries
            ? rowBoundaries[row + 1]
            : sourceFrame.y + Math.round((row + 1) * sourceFrame.height / rows);
        const sourceWidth = Math.max(1, sourceX1 - sourceX0);
        const sourceHeight = Math.max(1, sourceY1 - sourceY0);
        let sourceCell = keyedSource.clone().crop({
            x: sourceX0,
            y: sourceY0,
            w: sourceWidth,
            h: sourceHeight,
        });
        if (keepLargestComponent) keepLargestConnectedComponent(sourceCell);
        if (fitContent) {
            const contentBounds = getAlphaBounds(sourceCell);
            if (!contentBounds) throw new Error(`Frame ${frame} is empty before content fit`);
            sourceCell = sourceCell.crop({
                x: contentBounds.x,
                y: contentBounds.y,
                w: contentBounds.width,
                h: contentBounds.height,
            });
        }
        // Resize the complete source cell instead of independently fitting the
        // visible body. This preserves authored size changes, shared pivots and
        // anticipation/recovery spacing across an animation sequence.
        const availableSize = Math.max(1, Math.floor(cellSize * contentScale));
        const resizeSourceWidth = sourceCell.bitmap.width;
        const resizeSourceHeight = sourceCell.bitmap.height;
        const scale = Math.min(
            availableSize / resizeSourceWidth,
            availableSize / resizeSourceHeight,
        );
        const width = Math.max(1, Math.round(resizeSourceWidth * scale));
        const height = Math.max(1, Math.round(resizeSourceHeight * scale));
        sourceCell.resize({
            w: width,
            h: height,
            mode: ResizeStrategy.NEAREST_NEIGHBOR,
        });
        if (paletteColors) {
            sourceCell.quantize({
                colors: paletteColors,
                colorDistanceFormula: 'ciede2000',
                paletteQuantization: 'wuquant',
                imageQuantization: 'nearest',
            });
            forceBinaryAlpha(sourceCell);
        }

        let outputCell = new Jimp({ width: cellSize, height: cellSize, color: 0x00000000 });
        const pasteX = Math.floor((cellSize - width) / 2);
        const pasteY = Math.floor((cellSize - height) / 2);
        outputCell.composite(sourceCell, pasteX, pasteY);
        outputCell = alignVisibleContent(outputCell, alignX, alignY, alignmentGutter);
        const bounds = getAlphaBounds(outputCell);
        if (!bounds) throw new Error(`Frame ${frame} is empty after black key`);

        atlas.composite(outputCell, column * cellSize, row * cellSize);
        await outputCell.write(path.join(outputDir, `${prefix}-${frame + 1}.png`));

        const edgeTouch = bounds.x === 0
            || bounds.y === 0
            || bounds.x + bounds.width === cellSize
            || bounds.y + bounds.height === cellSize;
        frames.push({
            index: frame,
            label: labels[frame] || `${prefix}-${frame + 1}`,
            sourceBox: [sourceX0, sourceY0, sourceWidth, sourceHeight],
            alignedBbox: [bounds.x, bounds.y, bounds.width, bounds.height],
            nonTransparentPixels: bounds.pixels,
            edgeTouch,
            alphaMode: 'binary',
        });
    }

    await atlas.write(path.join(outputDir, 'sheet-transparent.png'));
    const edgeTouchFrames = frames.filter((frame) => frame.edgeTouch).map((frame) => frame.index);
    const metadata = {
        target: 'asset',
        mode: args.mode || 'generated-vfx-atlas',
        input,
        sourceLayout: { rows, cols, frames: frameCount },
        sourceFrame,
        sourceBoundaries: {
            columns: columnBoundaries,
            rows: rowBoundaries,
        },
        layout: { rows, cols, frames: frameCount },
        cellSize,
        contentScale,
        paletteColors,
        alignment: { x: alignX, y: alignY, gutter: alignmentGutter },
        blackKey: {
            enabled: blackKeyEnabled,
            threshold: blackKeyEnabled ? blackThreshold : null,
            alpha: 'binary',
        },
        scaleMode: 'preserve-source-cell',
        componentFilter: keepLargestComponent ? 'largest-8-connected' : 'none',
        contentFit: fitContent,
        frames,
        qcSummary: {
            frameCount,
            validFrameCount: frames.length,
            edgeTouchFrames,
            binaryAlpha: true,
            sharedPivotPreserved: true,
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
