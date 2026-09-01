import { DecorationType, Entity } from '@/types';

const ASSET_ROOT = '/assets/art/sunny-paper/maps/starfall-valley/landmarks';

const createImage = (src: string): HTMLImageElement => {
    const image = new Image();
    image.src = src;
    return image;
};

const receptionAltar = createImage(`${ASSET_ROOT}/reception-altar/processed/clean.png`);
const campfireFrames = Array.from({ length: 4 }, (_, index) =>
    createImage(`${ASSET_ROOT}/campfire/processed-v2/idle-${index + 1}.png`)
);
const leylineFrames = Array.from({ length: 4 }, (_, index) =>
    createImage(`${ASSET_ROOT}/leyline-node/processed-v2/idle-${index + 1}.png`)
);

const isReady = (image: HTMLImageElement): boolean =>
    image.complete && image.naturalWidth > 0 && image.naturalHeight > 0;

const drawAnchored = (
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    anchorY: number,
): void => {
    const height = width * (image.naturalHeight / image.naturalWidth);
    ctx.drawImage(image, x - width / 2, y - height * anchorY, width, height);
};

const isReceptionAltar = (entity: Entity): boolean =>
    entity.id === 'starfall_reception_altar' &&
    entity.subtype === DecorationType.RECEPTION_ALTAR;

export const renderStarfallGroundLandmarks = (
    ctx: CanvasRenderingContext2D,
    props: Entity[],
): void => {
    if (!isReady(receptionAltar)) return;
    const altar = props.find(isReceptionAltar);
    if (!altar) return;

    // The whole platform is a ground object. Its front lip is drawn again in
    // the y-sorted pass so actors on top are occluded but actors below are not.
    drawAnchored(ctx, receptionAltar, altar.pos.x, altar.pos.y, 300, 0.56);
};

const renderReceptionLip = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
): boolean => {
    if (!isReceptionAltar(entity) || !isReady(receptionAltar)) return false;

    const width = 300;
    const height = width * (receptionAltar.naturalHeight / receptionAltar.naturalWidth);
    // Only the vertical front fascia belongs in the foreground pass. Cropping
    // from 61% also redrew a large part of the walkable top over the actor,
    // which looked like the character was sinking through a flat platform.
    const lipStartRatio = 0.735;
    const sourceY = Math.floor(receptionAltar.naturalHeight * lipStartRatio);
    const sourceHeight = receptionAltar.naturalHeight - sourceY;
    const destinationY = entity.pos.y - height * 0.56 + height * lipStartRatio;
    const destinationHeight = height * (sourceHeight / receptionAltar.naturalHeight);

    ctx.drawImage(
        receptionAltar,
        0,
        sourceY,
        receptionAltar.naturalWidth,
        sourceHeight,
        entity.pos.x - width / 2,
        destinationY,
        width,
        destinationHeight,
    );
    return true;
};

const renderCampfire = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number,
): boolean => {
    if (!entity.id.startsWith('camp_starfall_')) return false;
    if (entity.campState === 'USED') return false;

    // The processed source contract is 200 ms per frame. `time` is a 60 Hz
    // logic tick, so 12 ticks preserves the authored five-frame-per-second
    // flame cadence instead of the previous fast, nervous switching.
    const framePosition = time / 12;
    const frameIndex = Math.floor(framePosition) % campfireFrames.length;
    const nextFrameIndex = (frameIndex + 1) % campfireFrames.length;
    const frame = campfireFrames[frameIndex];
    const nextFrame = campfireFrames[nextFrameIndex];
    if (!isReady(frame)) return false;

    ctx.save();
    if (entity.locked || entity.campState === 'LOCKED') {
        // A sealed camp is cool jade/blue, not a sepia "old photograph".
        ctx.filter = 'hue-rotate(145deg) saturate(0.82) brightness(0.88)';
        ctx.globalAlpha = 0.92;
    } else {
        ctx.filter = 'saturate(1.16) brightness(1.04)';
    }
    drawAnchored(ctx, frame, entity.pos.x, entity.pos.y + 8, 190, 0.941);
    if (isReady(nextFrame)) {
        const mix = framePosition - Math.floor(framePosition);
        // Blend only around the transition. Holding the authored key pose for
        // most of its duration keeps the flame crisp while removing hard pops.
        const transitionAlpha = Math.max(0, Math.min(1, (mix - 0.64) / 0.36));
        if (transitionAlpha > 0) {
            ctx.save();
            ctx.globalAlpha *= transitionAlpha;
            drawAnchored(ctx, nextFrame, entity.pos.x, entity.pos.y + 8, 190, 0.941);
            ctx.restore();
        }
    }

    if (!entity.locked) {
        const pulse = 0.5 + Math.sin(time * 0.11) * 0.15;
        const glow = ctx.createRadialGradient(
            entity.pos.x,
            entity.pos.y - 8,
            2,
            entity.pos.x,
            entity.pos.y - 8,
            62,
        );
        glow.addColorStop(0, `rgba(255, 196, 91, ${0.14 + pulse * 0.08})`);
        glow.addColorStop(1, 'rgba(255, 196, 91, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(entity.pos.x - 64, entity.pos.y - 72, 128, 100);
    }
    ctx.restore();
    return true;
};

const renderLeylineNode = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number,
    player?: Entity,
): boolean => {
    if (!entity.id.startsWith('starfall_node_')) return false;

    const active = entity.swordArrayActive === true;
    const framePosition = active ? time / 12 : 0;
    const frameIndex = Math.floor(framePosition) % leylineFrames.length;
    const nextFrameIndex = (frameIndex + 1) % leylineFrames.length;
    const frame = leylineFrames[frameIndex];
    if (!isReady(frame)) return false;

    ctx.save();
    if (!active) {
        ctx.filter = 'saturate(0.72) brightness(0.82)';
        ctx.globalAlpha = 0.92;
    } else {
        ctx.shadowColor = '#8ee7c9';
        ctx.shadowBlur = 5 + (Math.sin(time * 0.09) + 1) * 4;
    }
    drawAnchored(ctx, frame, entity.pos.x, entity.pos.y + 4, 258, 0.85);
    const nextFrame = leylineFrames[nextFrameIndex];
    if (active && isReady(nextFrame)) {
        const mix = framePosition - Math.floor(framePosition);
        const transitionAlpha = Math.max(0, Math.min(1, (mix - 0.7) / 0.3));
        if (transitionAlpha > 0) {
            ctx.save();
            ctx.globalAlpha *= transitionAlpha;
            drawAnchored(ctx, nextFrame, entity.pos.x, entity.pos.y + 4, 258, 0.85);
            ctx.restore();
        }
    }
    ctx.restore();

    if (!active && player && Math.hypot(player.pos.x - entity.pos.x, player.pos.y - entity.pos.y) < 110) {
        const bob = Math.sin(time * 0.08) * 3;
        ctx.save();
        ctx.font = 'bold 15px "Noto Sans SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff4c7';
        ctx.strokeStyle = 'rgba(39, 47, 38, 0.9)';
        ctx.lineWidth = 4;
        ctx.strokeText('[F] 唤醒界脉阵眼', entity.pos.x, entity.pos.y - 132 + bob);
        ctx.fillText('[F] 唤醒界脉阵眼', entity.pos.x, entity.pos.y - 132 + bob);
        ctx.restore();
    }
    return true;
};

export const tryRenderStarfallObjectLandmark = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number,
    player?: Entity,
): boolean =>
    renderReceptionLip(ctx, entity) ||
    renderCampfire(ctx, entity, time) ||
    renderLeylineNode(ctx, entity, time, player);
