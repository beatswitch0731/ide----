/**
 * Dragon Platform Collision System (天龙台碰撞系统)
 * 
 * Handles collision detection for the octagonal platform with:
 * - Octagon boundary (八角形边界)
 * - Dragon pillars x8 (盘龙柱)
 * - Railings along edges (栏杆)
 */

import { Vector2 } from '../types';

// ============================================
// CONFIGURATION
// ============================================

const CENTER_X = 2016;
const CENTER_Y = 2016;

export const DRAGON_PLATFORM_CONFIG = {
    center: { x: CENTER_X, y: CENTER_Y },

    // Octagon Parameters
    octagonRadius: 380,           // Outer radius of the octagon
    perspectiveScale: 0.55,       // Y-axis scale for 2.5D perspective
    octagonOffset: Math.PI / 8,   // Rotate 22.5° so one edge faces up

    // Pillar Parameters (8 pillars at each corner of octagon)
    pillarCount: 8,
    pillarDistance: 360,          // Distance from center to pillar
    pillarRadius: 22,             // Collision radius of each pillar

    // Railing Parameters (thin collision along edges)
    railingThickness: 15,         // How thick the railing collision is
    railingInset: 10,             // Inset from octagon edge
};

// ============================================
// OCTAGON VERTICES CALCULATION
// ============================================

/**
 * Get the 8 vertices of the octagonal platform in world space.
 * Applies 2.5D perspective scaling to Y coordinates.
 */
export const getOctagonVertices = (): Vector2[] => {
    const { center, octagonRadius, perspectiveScale, octagonOffset } = DRAGON_PLATFORM_CONFIG;
    const vertices: Vector2[] = [];

    for (let i = 0; i < 8; i++) {
        const angle = i * (Math.PI / 4) + octagonOffset;
        vertices.push({
            x: center.x + octagonRadius * Math.cos(angle),
            y: center.y + octagonRadius * Math.sin(angle) * perspectiveScale
        });
    }

    return vertices;
};

/**
 * Get the positions of all 8 dragon pillars.
 */
export const getPillarPositions = (): Vector2[] => {
    const { center, pillarDistance, perspectiveScale, octagonOffset, pillarCount } = DRAGON_PLATFORM_CONFIG;
    const pillars: Vector2[] = [];

    for (let i = 0; i < pillarCount; i++) {
        const angle = i * (Math.PI / 4) + octagonOffset;
        pillars.push({
            x: center.x + pillarDistance * Math.cos(angle),
            y: center.y + pillarDistance * Math.sin(angle) * perspectiveScale
        });
    }

    return pillars;
};

// ============================================
// COLLISION DETECTION
// ============================================

/**
 * Point-in-polygon test using ray casting algorithm.
 * Returns true if point (px, py) is inside the polygon defined by vertices.
 */
const pointInPolygon = (px: number, py: number, vertices: Vector2[]): boolean => {
    let inside = false;
    const n = vertices.length;

    for (let i = 0, j = n - 1; i < n; j = i++) {
        const xi = vertices[i].x, yi = vertices[i].y;
        const xj = vertices[j].x, yj = vertices[j].y;

        if (((yi > py) !== (yj > py)) &&
            (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) {
            inside = !inside;
        }
    }

    return inside;
};

/**
 * Check if a point is inside the octagonal platform boundary.
 */
export const isInsideOctagon = (px: number, py: number): boolean => {
    const vertices = getOctagonVertices();
    return pointInPolygon(px, py, vertices);
};

/**
 * Find the closest point on a line segment to a given point.
 */
const closestPointOnSegment = (px: number, py: number, ax: number, ay: number, bx: number, by: number): Vector2 => {
    const abx = bx - ax;
    const aby = by - ay;
    const apx = px - ax;
    const apy = py - ay;

    const ab2 = abx * abx + aby * aby;
    const ap_ab = apx * abx + apy * aby;
    let t = ap_ab / ab2;
    t = Math.max(0, Math.min(1, t));

    return {
        x: ax + t * abx,
        y: ay + t * aby
    };
};

/**
 * Clamp a point to be inside the octagon.
 * If outside, pushes it back to the nearest edge.
 */
export const clampToOctagon = (px: number, py: number): Vector2 => {
    const vertices = getOctagonVertices();

    if (pointInPolygon(px, py, vertices)) {
        return { x: px, y: py }; // Already inside
    }

    // Find closest point on any edge
    let closestDist = Infinity;
    let closestPoint: Vector2 = { x: px, y: py };

    for (let i = 0; i < vertices.length; i++) {
        const j = (i + 1) % vertices.length;
        const closest = closestPointOnSegment(
            px, py,
            vertices[i].x, vertices[i].y,
            vertices[j].x, vertices[j].y
        );

        const dist = Math.hypot(px - closest.x, py - closest.y);
        if (dist < closestDist) {
            closestDist = dist;
            closestPoint = closest;
        }
    }

    return closestPoint;
};

/**
 * Check collision with all 8 dragon pillars.
 * Returns a push vector if colliding, null otherwise.
 */
export const checkPillarCollision = (px: number, py: number, playerRadius: number): Vector2 | null => {
    const { pillarRadius } = DRAGON_PLATFORM_CONFIG;
    const pillars = getPillarPositions();

    let totalPushX = 0;
    let totalPushY = 0;
    let hasCollision = false;

    for (const pillar of pillars) {
        const dx = px - pillar.x;
        const dy = py - pillar.y;
        const dist = Math.hypot(dx, dy);
        const minDist = playerRadius + pillarRadius;

        if (dist < minDist && dist > 0.001) {
            hasCollision = true;
            const overlap = minDist - dist;
            const pushX = (dx / dist) * (overlap + 1);
            const pushY = (dy / dist) * (overlap + 1);
            totalPushX += pushX;
            totalPushY += pushY;
        }
    }

    return hasCollision ? { x: totalPushX, y: totalPushY } : null;
};

/**
 * Check collision with railings (edges of octagon).
 * Uses inner boundary check - if player is between octagon edge and railing,
 * push them inward.
 */
export const checkRailingCollision = (px: number, py: number, playerRadius: number): Vector2 | null => {
    const { octagonRadius, railingInset, center, perspectiveScale, octagonOffset } = DRAGON_PLATFORM_CONFIG;

    // Inner octagon boundary (where player must stay inside)
    const innerRadius = octagonRadius - railingInset;
    const innerVertices: Vector2[] = [];

    for (let i = 0; i < 8; i++) {
        const angle = i * (Math.PI / 4) + octagonOffset;
        innerVertices.push({
            x: center.x + innerRadius * Math.cos(angle),
            y: center.y + innerRadius * Math.sin(angle) * perspectiveScale
        });
    }

    // Check if player is outside inner boundary
    if (!pointInPolygon(px, py, innerVertices)) {
        // Push back to closest point on inner boundary
        let closestDist = Infinity;
        let closestPoint: Vector2 = { x: px, y: py };

        for (let i = 0; i < innerVertices.length; i++) {
            const j = (i + 1) % innerVertices.length;
            const closest = closestPointOnSegment(
                px, py,
                innerVertices[i].x, innerVertices[i].y,
                innerVertices[j].x, innerVertices[j].y
            );

            const dist = Math.hypot(px - closest.x, py - closest.y);
            if (dist < closestDist) {
                closestDist = dist;
                closestPoint = closest;
            }
        }

        // Push inward
        const pushX = closestPoint.x - px;
        const pushY = closestPoint.y - py;

        return { x: pushX, y: pushY };
    }

    return null;
};

/**
 * Combined collision check for Dragon Platform.
 * Returns the adjusted position after all collision resolutions.
 */
export const resolveDragonPlatformCollision = (
    px: number,
    py: number,
    playerRadius: number
): Vector2 => {
    let resultX = px;
    let resultY = py;

    // 1. Railing/Boundary Collision (includes octagon edge)
    const railingPush = checkRailingCollision(resultX, resultY, playerRadius);
    if (railingPush) {
        resultX += railingPush.x;
        resultY += railingPush.y;
    }

    // 2. Pillar Collision
    const pillarPush = checkPillarCollision(resultX, resultY, playerRadius);
    if (pillarPush) {
        resultX += pillarPush.x;
        resultY += pillarPush.y;
    }

    return { x: resultX, y: resultY };
};
