
import { Entity } from '../../../types';

// Helper for drawing rectangles
const r = (ctx: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
};

// --- 1. VILLAGE ELDER (Traditional Master) ---
// Style: Ink Wash, Wooden Wheelchair, Acupuncture
export const drawElderSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Wheelchair wobble animation (frail but alive)
    const wobble = Math.sin(time * 0.05) * 0.02;
    ctx.rotate(wobble);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 18, 22, 7, 0, 0, Math.PI * 2); ctx.fill();

    // --- WHEELCHAIR (Liangzhu Style Wood) ---
    // Lower center of gravity for sitting "in" it
    ctx.translate(0, 0);

    // 1. Back Wheels (Large)
    const drawWheel = (wx: number) => {
        ctx.save();
        ctx.translate(wx, 5); // Wheels touch ground
        ctx.fillStyle = '#451a03'; // Dark Mahogany Ring
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2a0a0a'; // Inner dark
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
        // Spokes
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5;
        for (let i = 0; i < 8; i++) {
            const a = i * (Math.PI / 4) + time * 0.02; // Slow roll if moving? or just aesthetic
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); ctx.stroke();
        }
        ctx.fillStyle = '#5d4037'; // Hub
        ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    };
    drawWheel(-16);
    drawWheel(16);

    // 2. Chair Structure (Back & Seat)
    ctx.fillStyle = '#3f2c22'; // Dark Wood
    // Backrest (Tall)
    ctx.fillRect(-14, -40, 28, 45);
    // Top Ornament on Backrest
    ctx.fillStyle = '#5d4037';
    ctx.beginPath();
    ctx.moveTo(-16, -40); ctx.lineTo(16, -40);
    ctx.quadraticCurveTo(0, -50, -16, -40);
    ctx.fill();

    // Seat Cushion
    ctx.fillStyle = '#1e3a8a'; // Blue cushion
    ctx.fillRect(-12, 0, 24, 6);

    // --- THE ELDER (Sitting IN the chair) ---

    // 3. Lower Body (Legs covered in blanket/robe)
    const robeGrad = ctx.createLinearGradient(0, -10, 0, 20);
    robeGrad.addColorStop(0, '#4b5563'); // Dark Grey
    robeGrad.addColorStop(1, '#1f2937'); // Shadow
    ctx.fillStyle = robeGrad;

    ctx.beginPath();
    ctx.moveTo(-11, 0); // Hip
    ctx.lineTo(11, 0);
    ctx.lineTo(12, 18); // Knees/Feet drape
    ctx.quadraticCurveTo(0, 22, -12, 18);
    ctx.fill();

    // Knee definition (Shadow)
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.arc(-5, 5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, 5, 4, 0, Math.PI * 2); ctx.fill();

    // 4. Upper Body
    ctx.fillStyle = '#9ca3af'; // Lighter Grey Robe
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.lineTo(14, -25); // Shoulders
    ctx.quadraticCurveTo(0, -28, -14, -25);
    ctx.fill();

    // Inner Robe collar
    ctx.fillStyle = '#1e3a8a'; // Royal Blue
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(4, -10); ctx.lineTo(-4, -10); ctx.fill();

    // 5. Chair Armrests (In front of torso side, behind hands)
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-18, -10, 4, 15); // L Armrest vertical support
    ctx.fillRect(14, -10, 4, 15);  // R Armrest vertical support
    ctx.fillRect(-18, -10, 6, 2);  // L Armrest top
    ctx.fillRect(12, -10, 6, 2);   // R Armrest top

    // 6. Arms & Hands (Resting on armrests/lap)
    ctx.fillStyle = '#9ca3af'; // Sleeve
    ctx.beginPath(); ctx.ellipse(-14, -5, 5, 10, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, -5, 5, 10, -0.3, 0, Math.PI * 2); ctx.fill();

    // Hands (Pale, bony)
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath(); ctx.arc(-14, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, 0, 3, 0, Math.PI * 2); ctx.fill();

    // --- HEAD (Clearer & More Detailed) ---
    ctx.translate(0, -32); // Neck position

    // Neck
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(-3, 0, 6, 4);

    // Face Shape (More defined)
    ctx.fillStyle = '#f3e8ff'; // Very pale skin
    ctx.beginPath();
    ctx.moveTo(-7, -8); // Temples
    ctx.lineTo(7, -8);
    ctx.lineTo(6, 2); // Cheeks
    ctx.quadraticCurveTo(0, 8, -6, 2); // Chin
    ctx.lineTo(-7, -8);
    ctx.fill();

    // Facial Features
    // Eye Sockets
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.beginPath(); ctx.arc(-3, -2, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -2, 2.5, 0, Math.PI * 2); ctx.fill();

    // Eyes (Cloudy - Cataracts)
    ctx.fillStyle = '#e5e7eb'; // Cloudy white/grey
    ctx.beginPath(); ctx.arc(-3, -2, 1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -2, 1, 0, Math.PI * 2); ctx.fill();

    // Nose
    ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(-1, 2); ctx.lineTo(1, 2); ctx.stroke();

    // Wrinkles (Forehead & Cheeks)
    ctx.strokeStyle = '#d1d5db'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(-4, -6); ctx.quadraticCurveTo(0, -5, 4, -6); ctx.stroke(); // Forehead
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-6, 3); ctx.stroke(); // Cheek L
    ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(6, 3); ctx.stroke(); // Cheek R

    // Hair (White)
    ctx.fillStyle = '#f9fafb';
    // Top bun
    ctx.beginPath(); ctx.arc(0, -10, 6, Math.PI, 0); ctx.fill();
    // Side hair
    ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(-9, 0); ctx.lineTo(-7, 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, -8); ctx.lineTo(9, 0); ctx.lineTo(7, 2); ctx.fill();
    // Hairpin
    ctx.fillStyle = '#1e1b4b'; // Wood/Dark pin
    ctx.fillRect(-8, -11, 16, 1.5);

    // Beard (Long, flowing)
    ctx.fillStyle = '#f9fafb';
    ctx.beginPath();
    ctx.moveTo(-6, 2); // Sideburns connect
    ctx.quadraticCurveTo(0, 5, 6, 2); // Under nose
    ctx.lineTo(4, 20 + Math.sin(time * 0.05) * 2); // Long tip
    ctx.lineTo(-4, 20 + Math.sin(time * 0.05) * 2);
    ctx.fill();

    // Eyebrows (Long, drooping)
    ctx.strokeStyle = '#f9fafb'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-2, -5); ctx.quadraticCurveTo(-6, -4, -8, -1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -5); ctx.quadraticCurveTo(6, -4, 8, -1); ctx.stroke();

    // --- DETAILS ---
    // Moxa Smoke (Wisps) rising from behind/chair
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; ctx.lineWidth = 1;
    const smokeY = (time * 0.02) % 30;
    const smokeX = Math.sin(time * 0.05) * 5;
    ctx.beginPath();
    ctx.moveTo(10, 10);
    ctx.quadraticCurveTo(15 + smokeX, 10 - smokeY / 2, 10 + smokeX / 2, 10 - smokeY);
    ctx.stroke();

    ctx.restore();
};

// --- 2. BLACKSMITH (Heavy Impasto Style) ---
// Style: Muscular, Sweat, Iron Gauntlet, Forge
export const drawBlacksmithSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Heavy breathing animation
    const breathe = Math.sin(time * 0.08) * 1;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 5, 18, 6, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, -28);

    // --- LEGS ---
    // Wide stance
    ctx.fillStyle = '#1c1917'; // Dark pants
    ctx.beginPath();
    ctx.moveTo(-10, 10); ctx.lineTo(-14, 28); ctx.lineTo(-6, 28); ctx.lineTo(-4, 10); // L
    ctx.moveTo(10, 10); ctx.lineTo(14, 28); ctx.lineTo(6, 28); ctx.lineTo(4, 10); // R
    ctx.fill();

    // Boots
    ctx.fillStyle = '#451a03'; // Leather
    ctx.fillRect(-15, 28, 10, 6);
    ctx.fillRect(5, 28, 10, 6);

    ctx.translate(0, breathe);

    // --- TORSO (Muscular) ---
    // Skin (Bronzed & Sweaty)
    const skinColor = '#b45309';
    const highlight = '#d97706';

    ctx.fillStyle = skinColor;
    // Main Torso shape (V-taper)
    ctx.beginPath();
    ctx.moveTo(-12, -8); ctx.lineTo(12, -8); // Shoulders
    ctx.lineTo(8, 12); ctx.lineTo(-8, 12);   // Waist
    ctx.fill();

    // Muscle definitions (Pecs/Abs lines)
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 8); ctx.stroke(); // Center line
    ctx.beginPath(); ctx.moveTo(-10, 2); ctx.quadraticCurveTo(-5, 5, 0, 2); ctx.stroke(); // Pecs

    // Apron (Leather)
    ctx.fillStyle = '#78350f'; // Dark leather
    ctx.fillRect(-9, 8, 18, 16);
    // Apron strap
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-10, -6); ctx.stroke();

    // --- ARMS ---
    // Left Arm (Normal, muscular)
    ctx.fillStyle = skinColor;
    ctx.beginPath(); ctx.ellipse(-14, 0, 5, 12, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-16, 12, 4, 10, 0.2, 0, Math.PI * 2); ctx.fill(); // Forearm

    // Right Arm (IRON GAUNTLET - The "Iron Hand")
    // Massive, crude iron
    ctx.save();
    ctx.translate(14, 0);
    ctx.rotate(-0.1);

    // Shoulder pauldron (Iron)
    ctx.fillStyle = '#171717'; // Black Iron
    ctx.beginPath(); ctx.arc(0, -6, 7, 0, Math.PI * 2); ctx.fill();

    // Upper Arm (Iron plated)
    ctx.fillStyle = '#262626';
    ctx.fillRect(-5, -4, 10, 14);

    // Forearm (Massive gauntlet)
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(-7, 8, 14, 14);
    // Heat vents / Runes (Glowing Orange)
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-2, 10, 4, 10);

    // Hand holding Hammer
    ctx.fillStyle = '#171717';
    ctx.beginPath(); ctx.arc(0, 24, 6, 0, Math.PI * 2); ctx.fill();

    // --- HAMMER ---
    ctx.translate(0, 20);
    ctx.rotate(0.4);
    // Handle
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-3, -10, 6, 40);
    // Head (Octagon Iron)
    ctx.fillStyle = '#4b5563'; // Steel
    ctx.beginPath();
    ctx.moveTo(-10, 20); ctx.lineTo(10, 20); ctx.lineTo(14, 30); ctx.lineTo(10, 40);
    ctx.lineTo(-10, 40); ctx.lineTo(-14, 30); ctx.closePath();
    ctx.fill();
    ctx.restore();

    // --- HEAD ---
    ctx.translate(0, -12);
    // Head shape
    ctx.fillStyle = skinColor;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    // Bandana (Red, sweat-soaked)
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-7, -6, 14, 4);
    // Beard (Black/Grey bushy)
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.lineTo(4, 8); ctx.lineTo(-4, 8); ctx.fill();

    ctx.restore();
};

// --- 3. MERCHANT (Jade Linglong) ---
// Style: Gongbi, Silk, Green/Gold, Incense
export const drawMerchantSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const t = time * 0.05;

    // 1. Incense Smoke (Background)
    const smokeCount = 3;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < smokeCount; i++) {
        const sx = Math.sin(t * 0.5 + i) * 20;
        const sy = Math.cos(t * 0.3 + i) * 10 - 20;
        const size = 4 + Math.sin(t + i) * 2;
        ctx.beginPath(); ctx.arc(sx, sy, size, 0, Math.PI * 2); ctx.fill();
    }

    // 2. Character Body
    const breathe = Math.sin(time * 0.1) * 0.5;
    ctx.translate(0, breathe);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(0, 5, 12, 4, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, -28);

    // -- DRESS (Green Silk Hanfu/Qipao) --
    // Elegant S-curve posture hint
    ctx.rotate(0.05);

    // Skirt/Lower
    const dressGrad = ctx.createLinearGradient(-10, 0, 10, 0);
    dressGrad.addColorStop(0, '#064e3b'); // Dark Green
    dressGrad.addColorStop(0.5, '#10b981'); // Emerald
    dressGrad.addColorStop(1, '#064e3b');

    ctx.fillStyle = dressGrad;
    ctx.beginPath();
    ctx.moveTo(-7, -5); ctx.lineTo(7, -5); // Waist
    ctx.quadraticCurveTo(10, 10, 8, 38);   // Right hip/leg
    ctx.lineTo(-8, 38);
    ctx.quadraticCurveTo(-10, 10, -7, -5); // Left hip
    ctx.fill();

    // Embroidery (Gold Peonies)
    ctx.fillStyle = '#facc15'; // Gold
    ctx.beginPath(); ctx.arc(4, 25, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-3, 15, 2, 0, Math.PI * 2); ctx.fill();

    // -- UPPER BODY --
    ctx.fillStyle = '#065f46'; // Slightly darker top
    ctx.beginPath();
    ctx.moveTo(-7, -5); ctx.lineTo(7, -5);
    ctx.lineTo(8, -18); ctx.lineTo(-8, -18);
    ctx.fill();

    // Collar (Gold trim)
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, -14); ctx.stroke(); // Qipao neck

    // -- ARMS --
    // Right arm holding Fan
    ctx.save();
    ctx.translate(9, -10);
    ctx.rotate(-0.2);
    // Sleeve
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.ellipse(0, 5, 4, 10, 0, 0, Math.PI * 2); ctx.fill();
    // Hand
    ctx.fillStyle = '#fef3c7'; // Pale skin
    ctx.beginPath(); ctx.arc(0, 16, 2.5, 0, Math.PI * 2); ctx.fill();

    // Fan (Folding, Sandalwood)
    ctx.translate(0, 16);
    ctx.rotate(-0.5 + Math.sin(t) * 0.1); // Fanning motion
    ctx.fillStyle = '#fde68a'; // Paper
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 14, -Math.PI / 2, 0); ctx.fill();
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 0.5; // Ribs
    for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-Math.PI / 2 + i * 0.3) * 14, Math.sin(-Math.PI / 2 + i * 0.3) * 14); ctx.stroke();
    }
    ctx.restore();

    // Left arm (Abacus?)
    ctx.save();
    ctx.translate(-9, -10);
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.ellipse(0, 5, 4, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(0, 15, 2.5, 0, Math.PI * 2); ctx.fill();
    // Abacus (Gold)
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, 12, 8, 5);
    ctx.restore();

    // -- HEAD --
    ctx.translate(0, -18);
    // Face
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 7, 0, 0, Math.PI * 2); ctx.fill();

    // Makeup
    ctx.fillStyle = '#ef4444'; // Lips
    ctx.fillRect(-1, 2, 2, 1);
    ctx.fillStyle = '#000'; // Eyes
    ctx.fillRect(-3, -1, 2, 1); ctx.fillRect(1, -1, 2, 1);

    // Hair (Elaborate Bun)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, -3, 7, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -6, 5, 0, Math.PI * 2); ctx.fill();
    // Jade Hairpin
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(4, -8, 6, 2);
    // Gold Dangle
    const dangle = Math.sin(t * 2) * 2;
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(9, -7); ctx.lineTo(9 + dangle, -2); ctx.stroke();

    ctx.restore();
};

// --- 4. DRUNKARD (Drunken Immortal) ---
// Style: Wild Ink, Rags, Giant Gourd, Drunken Fist
export const drawDrunkardSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const t = time * 0.05;

    // Drunken Sway (Exaggerated, circular)
    const swayX = Math.sin(t * 0.5) * 5;
    const swayY = Math.cos(t * 0.7) * 2;
    const rotate = Math.sin(t * 0.3) * 0.2;

    ctx.translate(swayX, swayY);
    ctx.rotate(rotate);

    // Shadow (follows him loosely)
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0 - swayX, 15 - swayY, 15, 5, 0, 0, Math.PI * 2); ctx.fill();

    // --- GIANT GOURD (On Back/Side) ---
    ctx.save();
    ctx.translate(10, -15);
    ctx.rotate(0.3);
    const gourdGrad = ctx.createLinearGradient(-10, -20, 10, 20);
    gourdGrad.addColorStop(0, '#fcd34d'); // Yellowish
    gourdGrad.addColorStop(1, '#b45309'); // Brown/Aged
    ctx.fillStyle = gourdGrad;
    // Bottom bulb
    ctx.beginPath(); ctx.arc(0, 10, 14, 0, Math.PI * 2); ctx.fill();
    // Top bulb
    ctx.beginPath(); ctx.arc(0, -10, 9, 0, Math.PI * 2); ctx.fill();
    // Neck
    ctx.fillStyle = '#b45309'; ctx.fillRect(-3, -2, 6, 4);
    // Red Rope/Tassel
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(5, -5); ctx.lineTo(8, 5); ctx.stroke();
    ctx.restore();

    // --- BODY (Rags) ---
    ctx.translate(0, -10);

    // Pants (Baggy, torn)
    ctx.fillStyle = '#57534e'; // Grey/Brown
    ctx.beginPath();
    ctx.moveTo(-10, 10); ctx.lineTo(-15, 30); ctx.lineTo(-5, 30); // L Leg
    ctx.lineTo(0, 15);
    ctx.lineTo(5, 30); ctx.lineTo(15, 30); ctx.lineTo(10, 10); // R Leg
    ctx.fill();
    // Patches
    ctx.fillStyle = '#3f2c22'; ctx.fillRect(-12, 20, 4, 4);

    // Torso (Loose robes, open chest)
    ctx.fillStyle = '#d6d3d1'; // Dirty white
    ctx.beginPath();
    ctx.moveTo(-12, -15); ctx.lineTo(12, -15);
    ctx.lineTo(14, 15); ctx.lineTo(-14, 15);
    ctx.fill();
    // Chest exposed
    ctx.fillStyle = '#d6c0a6'; // Skin
    ctx.beginPath(); ctx.moveTo(-4, -15); ctx.lineTo(4, -15); ctx.lineTo(0, 5); ctx.fill();

    // Arms (Flailing/Pose)
    // Left Arm (Holding air/cup?)
    ctx.fillStyle = '#d6d3d1';
    ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(-25, 0); ctx.lineTo(-20, 5); ctx.lineTo(-12, 0); ctx.fill();
    ctx.fillStyle = '#d6c0a6'; ctx.beginPath(); ctx.arc(-26, 2, 3, 0, Math.PI * 2); ctx.fill();

    // Right Arm (Hugging gourd or balance)
    ctx.fillStyle = '#d6d3d1';
    ctx.beginPath(); ctx.moveTo(12, -10); ctx.lineTo(20, 5); ctx.lineTo(15, 8); ctx.lineTo(12, 0); ctx.fill();
    ctx.fillStyle = '#d6c0a6'; ctx.beginPath(); ctx.arc(21, 6, 3, 0, Math.PI * 2); ctx.fill();

    // --- HEAD ---
    ctx.translate(0, -18);
    // Face (Red flush)
    ctx.fillStyle = '#fca5a5'; // Pinkish skin
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();

    // Hair (Messy bun)
    ctx.fillStyle = '#1c1917'; // Black/Grey
    ctx.beginPath(); ctx.arc(0, -5, 8, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(-8, 0, 3, 0, Math.PI * 2); ctx.fill(); // Messy side
    ctx.beginPath(); ctx.arc(8, -2, 4, 0, Math.PI * 2); ctx.fill(); // Messy side

    // Expression
    ctx.fillStyle = '#000';
    ctx.fillRect(-4, -1, 3, 1); // Eye closed
    ctx.fillRect(2, -2, 2, 2); // Eye open (Glint)
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 3, 2, 0, Math.PI); ctx.stroke(); // Grin

    ctx.restore();
};

// --- 5. ASSASSIN (Shadowless) ---
// Style: Night Walker, Face Wrap, Dual Daggers, Ink Smoke
export const drawAssassinSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Crouched / Ready pose
    const crouch = Math.sin(time * 0.1) * 2;
    ctx.translate(0, 5 + crouch);

    // Shadow (dissolving)
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(0, 10, 12, 4, 0, 0, Math.PI * 2); ctx.fill();

    // --- BODY (Tight Night Suit) ---
    ctx.fillStyle = '#0f172a'; // Dark Slate/Black

    // Legs (Crouched)
    ctx.beginPath();
    ctx.moveTo(-5, 5); ctx.lineTo(-12, 20); ctx.lineTo(-8, 22); ctx.lineTo(0, 10);
    ctx.moveTo(5, 5); ctx.lineTo(12, 20); ctx.lineTo(8, 22); ctx.lineTo(0, 10);
    ctx.fill();

    // Torso
    ctx.translate(0, -5);
    ctx.fillStyle = '#1e293b'; // Slightly lighter armor plates
    ctx.fillRect(-8, -10, 16, 20);
    // Bandages/Straps
    ctx.fillStyle = '#334155';
    ctx.fillRect(-8, -5, 16, 2);
    ctx.fillRect(-8, 2, 16, 2);

    // Scarf/Cape (Flowing Ink effect)
    const t = time * 0.05;
    ctx.fillStyle = '#020617'; // Ink Black
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(6, -12);
    // Flowing tail
    const tipX = Math.sin(t) * 10;
    ctx.lineTo(8 + tipX, 5);
    ctx.lineTo(0 + tipX, 15);
    ctx.lineTo(-8 + tipX, 5);
    ctx.fill();

    // --- ARMS & WEAPONS ---
    // Arms (Reverse grip)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(-18, 5); ctx.lineTo(-14, 8); ctx.lineTo(-6, -2); ctx.fill(); // L
    ctx.beginPath(); ctx.moveTo(8, -8); ctx.lineTo(18, 5); ctx.lineTo(14, 8); ctx.lineTo(6, -2); ctx.fill();   // R

    // Daggers (Damascus Steel - Dark Grey with glint)
    const drawDagger = (x: number, scale: number) => {
        ctx.save();
        ctx.translate(x, 5);
        ctx.scale(scale, 1); // Flip for other hand
        ctx.rotate(0.5); // Angle back

        // Blade
        ctx.fillStyle = '#64748b'; // Dark Steel
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.lineTo(3, 10); ctx.lineTo(3, 0); ctx.fill();
        // Edge Glint
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke();
        // Hilt
        ctx.fillStyle = '#000';
        ctx.fillRect(-2, -4, 6, 4);
        ctx.restore();
    };
    drawDagger(-18, 1);
    drawDagger(18, -1);

    // --- HEAD ---
    ctx.translate(0, -12);
    // Hood
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();

    // Face (White Porcelain Mask - Blank)
    ctx.fillStyle = '#f8fafc'; // White
    ctx.beginPath(); ctx.ellipse(0, 1, 6, 7, 0, 0, Math.PI * 2); ctx.fill();

    // No features, just shadow under hood
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, -6, 6, 0, Math.PI, false); ctx.stroke();

    ctx.restore();
};

// --- RETAINED: Helper for Guard (Wuxia General) from previous update ---
export const drawGuardSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const t = time * 0.05;
    const breathe = Math.sin(t * 0.5) * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 5, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(0, -35); const wind = Math.sin(t * 0.8) * 0.1; ctx.rotate(wind); ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(18, 45); ctx.quadraticCurveTo(0, 50, -18, 45); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(20, -10 + breathe * 0.2); ctx.rotate(0.1); ctx.fillStyle = '#271c19'; ctx.fillRect(-2, -60, 4, 80); ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(0, -60, 6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2; const tasselSway = Math.sin(t * 2) * 3; ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(5 + tasselSway, -55, 2 + tasselSway, -45); ctx.stroke(); const bladeGrad = ctx.createLinearGradient(0, -60, 10, -90); bladeGrad.addColorStop(0, '#94a3b8'); bladeGrad.addColorStop(0.5, '#e2e8f0'); bladeGrad.addColorStop(1, '#64748b'); ctx.fillStyle = bladeGrad; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(12, -70); ctx.quadraticCurveTo(15, -90, 0, -100); ctx.quadraticCurveTo(-8, -80, 0, -60); ctx.fill(); ctx.restore();
    ctx.translate(0, breathe); ctx.translate(0, -20); ctx.fillStyle = '#451a03'; ctx.fillRect(-10, 15, 20, 20); ctx.fillStyle = '#57534e'; for (let r = 0; r < 3; r++) { for (let c = 0; c < 4; c++) { const px = -12 + c * 6; const py = 15 + r * 6; ctx.fillRect(px, py, 5, 5); ctx.fillStyle = '#a8a29e'; ctx.fillRect(px + 2, py + 2, 1, 1); ctx.fillStyle = '#57534e'; } } ctx.fillStyle = '#171717'; ctx.fillRect(-12, 32, 8, 8); ctx.fillRect(4, 32, 8, 8); ctx.fillStyle = '#1c1917'; ctx.fillRect(-14, -10, 28, 25); ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(14, -10); ctx.lineTo(10, 15); ctx.lineTo(-10, 15); ctx.fill(); ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fcd34d'; ctx.beginPath(); ctx.arc(-2, -2, 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#451a03'; ctx.beginPath(); ctx.moveTo(-14, -12); ctx.quadraticCurveTo(-22, -10, -22, 0); ctx.lineTo(-14, -2); ctx.fill(); ctx.beginPath(); ctx.moveTo(14, -12); ctx.quadraticCurveTo(22, -10, 22, 0); ctx.lineTo(14, -2); ctx.fill();
    ctx.translate(0, -14); ctx.fillStyle = '#d6c0a6'; ctx.fillRect(-7, -8, 14, 10); ctx.fillStyle = '#171717'; ctx.beginPath(); ctx.moveTo(-3, 2); ctx.lineTo(0, 6); ctx.lineTo(3, 2); ctx.fill(); ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-2, -2); ctx.stroke(); ctx.fillStyle = '#292524'; ctx.beginPath(); ctx.arc(0, -8, 8, Math.PI, 0); ctx.fill(); ctx.fillRect(-8, -8, 16, 2); ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(-5, -12, -2, -8); ctx.lineTo(2, -8); ctx.quadraticCurveTo(5, -12, 0, -16); ctx.fill(); ctx.restore();
};

export const drawHealerSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const t = time * 0.05; const float = Math.sin(t * 0.5) * 1; ctx.translate(0, float);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 5, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(0, -25); ctx.fillStyle = '#78350f'; ctx.fillRect(-14, -25, 28, 40); ctx.fillStyle = '#92400e'; ctx.fillRect(-12, -23, 24, 36); ctx.fillStyle = '#451a03'; for (let i = 1; i < 4; i++) { ctx.fillRect(-12, -23 + i * 9, 24, 1); } ctx.fillRect(0, -23, 1, 36); ctx.fillStyle = '#facc15'; for (let r = 0; r < 4; r++) { ctx.fillRect(-6, -19 + r * 9, 2, 2); ctx.fillRect(6, -19 + r * 9, 2, 2); } ctx.fillStyle = '#573010'; ctx.fillRect(-16, -28, 32, 4); ctx.restore();
    ctx.translate(0, -32); const skirtGrad = ctx.createLinearGradient(0, 10, 0, 38); skirtGrad.addColorStop(0, '#fdf2f8'); skirtGrad.addColorStop(1, '#fbcfe8'); ctx.fillStyle = skirtGrad; ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(8, 10); ctx.quadraticCurveTo(12, 25, 14, 38); ctx.lineTo(-14, 38); ctx.quadraticCurveTo(-12, 25, -8, 10); ctx.fill(); ctx.fillStyle = '#86efac'; ctx.fillRect(-6, 10, 12, 20); ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(0, 10, 3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(-4, 25); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(4, 25); ctx.stroke(); ctx.fillStyle = '#a16207'; ctx.beginPath(); ctx.arc(8, 12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(8, 12); ctx.lineTo(-8, 12); ctx.fill(); ctx.strokeStyle = '#f9a8d4'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, 8); ctx.lineTo(8, 0); ctx.stroke(); ctx.fillStyle = '#fdf2f8'; ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-18, 10, -14, 20); ctx.lineTo(-8, 10); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, 2); ctx.quadraticCurveTo(18, 10, 14, 20); ctx.lineTo(8, 10); ctx.fill(); ctx.fillStyle = '#ffedd5'; ctx.beginPath(); ctx.arc(-12, 18, 2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(12, 18, 2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#15803d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(12, 18); ctx.lineTo(12, 14); ctx.lineTo(14, 12); ctx.stroke();
    ctx.fillStyle = '#ffedd5'; ctx.beginPath(); ctx.ellipse(0, -2, 6, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#171717'; ctx.beginPath(); ctx.arc(0, -4, 7, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -8, 4, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.stroke(); ctx.fillStyle = '#000'; ctx.fillRect(-3, -2, 1, 1); ctx.fillRect(2, -2, 1, 1); ctx.strokeStyle = '#b45309'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(0, 1, 2, 0.2, Math.PI - 0.2); ctx.stroke();
    const butterflyCount = 2; for (let i = 0; i < butterflyCount; i++) { const offset = i * Math.PI; const bx = Math.cos(t * 0.8 + offset) * 20; const by = Math.sin(t * 1.2 + offset) * 15 - 10; ctx.save(); ctx.translate(bx, by); const flap = Math.sin(time * 0.4 + i * 10); ctx.scale(Math.abs(flap), 1); ctx.fillStyle = i % 2 === 0 ? '#fef9c3' : '#e0f2fe'; ctx.strokeStyle = '#000'; ctx.lineWidth = 0.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-5, -5, -5, 5, 0, 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(5, -5, 5, 5, 0, 2); ctx.fill(); ctx.stroke(); ctx.restore(); } ctx.restore();
};

export const drawScoutEnemySprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    ctx.translate(0, 5);
    ctx.fillStyle = '#450a0a'; ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(-12, 25); ctx.lineTo(-8, 25); ctx.lineTo(-4, 15); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 10); ctx.lineTo(12, 25); ctx.lineTo(8, 25); ctx.lineTo(4, 15); ctx.fill();
    ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(8, 20); ctx.lineTo(0, 15); ctx.lineTo(-8, 20); ctx.lineTo(-10, 0); ctx.fill();
    ctx.fillStyle = '#1c1917'; ctx.fillRect(-9, 8, 18, 3);

    ctx.translate(0, -8);
    ctx.fillStyle = '#450a0a'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(10, -5); ctx.lineTo(10, 5); ctx.lineTo(-10, 5); ctx.lineTo(-10, -5); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ef4444'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 5;
    ctx.beginPath(); ctx.arc(-3, -1, 1.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(3, -1, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-2, -4, 1, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(2, -4, 1, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

    ctx.translate(12, 10); ctx.rotate(0.5); ctx.fillStyle = '#a3e635'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2, 10); ctx.lineTo(-2, 10); ctx.fill();
    ctx.fillStyle = '#525252'; ctx.fillRect(-1, -4, 2, 4);
    ctx.restore();
};

export const drawCultPriestSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const hover = Math.sin(time * 0.05) * 5 - 10; ctx.translate(0, hover);
    ctx.save(); ctx.translate(0, -hover + 30); ctx.scale(1 + Math.sin(time * 0.1) * 0.2, 1); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(15, -10); ctx.lineTo(12, 30); ctx.lineTo(0, 35); ctx.lineTo(-12, 30); ctx.lineTo(-15, -10); ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)'; ctx.lineWidth = 1; const streamY = (time * 2) % 40; ctx.beginPath(); ctx.moveTo(-5, -20 + streamY); ctx.lineTo(-5, -15 + streamY); ctx.moveTo(5, -10 + streamY); ctx.lineTo(5, -5 + streamY); ctx.stroke();

    ctx.translate(0, -25); ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(5, 5); ctx.lineTo(0, 8); ctx.lineTo(-5, 5); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(-3, -2, 2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(3, -2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a855f7'; ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 5; ctx.fillRect(-3.5, -2.5, 1, 1); ctx.fillRect(2.5, -2.5, 1, 1); ctx.shadowBlur = 0;

    ctx.translate(0, 25);
    ctx.fillStyle = '#94a3b8'; ctx.save(); ctx.translate(-18, -5); ctx.rotate(Math.sin(time * 0.1) * 0.2); ctx.fillRect(0, 0, 3, 8); ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-2, 12); ctx.lineTo(5, 12); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#94a3b8'; ctx.save(); ctx.translate(15, -5); ctx.rotate(-Math.sin(time * 0.1) * 0.2); ctx.fillRect(0, 0, 3, 8); ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-2, 12); ctx.lineTo(5, 12); ctx.fill(); ctx.restore();

    const t = time * 0.05;
    for (let i = 0; i < 3; i++) {
        const angle = t + (i * Math.PI * 2 / 3); const ox = Math.cos(angle) * 25; const oy = Math.sin(angle) * 10 - 20;
        ctx.fillStyle = '#581c87'; ctx.shadowColor = '#000'; ctx.shadowBlur = 5; ctx.beginPath(); ctx.arc(ox, oy, 3, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    ctx.restore();
};

export const drawSwordSaintSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const glitch = Math.random() > 0.95 ? (Math.random() - 0.5) * 5 : 0; ctx.translate(glitch, 0);
    ctx.globalAlpha = 0.7 + Math.sin(time * 0.1) * 0.1;

    ctx.fillStyle = '#f8fafc'; ctx.shadowColor = '#bae6fd'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(15, 30); ctx.lineTo(-15, 30); ctx.fill();
    ctx.fillRect(-10, -25, 20, 20);
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-25, -10); ctx.lineTo(-20, 10); ctx.lineTo(-10, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -20); ctx.lineTo(25, -10); ctx.lineTo(20, 10); ctx.lineTo(10, 0); ctx.fill();

    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(0, -35); ctx.quadraticCurveTo(15, -30, 10, -10); ctx.lineTo(5, 10); ctx.lineTo(-5, 10); ctx.lineTo(-10, -10); ctx.quadraticCurveTo(-15, -30, 0, -35); ctx.fill(); ctx.shadowBlur = 0;

    const swordCount = 5;
    for (let i = 0; i < swordCount; i++) {
        const angle = ((i - 2) * 0.3) + Math.sin(time * 0.05 + i) * 0.1; const radius = 40;
        ctx.save(); ctx.translate(0, -20); ctx.rotate(angle); ctx.translate(0, -radius);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'; ctx.shadowColor = '#bae6fd'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(3, 0); ctx.lineTo(0, 25); ctx.lineTo(-3, 0); ctx.fill(); ctx.restore();
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)'; ctx.lineWidth = 1; const scanY = (time * 2) % 60 - 30; ctx.beginPath(); ctx.moveTo(-20, scanY); ctx.lineTo(20, scanY); ctx.stroke();
    ctx.restore();
};
