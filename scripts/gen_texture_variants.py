import random
import math
from PIL import Image, ImageDraw

OUTPUT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
SIZE = (512, 512)

# ==========================================
# PALETTES
# ==========================================
PALETTE_QINGLV = [
    (30, 58, 31),   # Dark
    (54, 88, 62),   # Mid-Dark
    (74, 124, 89),  # Mid
    (115, 163, 102),# Light
    (167, 201, 87)  # Highlight
]

# ==========================================
# NOISE UTILS
# ==========================================
# (Simplified Perlin impl for brevity, reusing the one from previous logic ideally, but copy-pasting for standalone safety)
perm = [random.randint(0, 255) for _ in range(512)]
def fade(t): return t * t * t * (t * (t * 6 - 15) + 10)
def lerp(a, b, t): return a + (b - a) * t
def grad(hash_val, x, y, z):
    h = hash_val & 15
    u = x if h < 8 else y
    v = y if h < 4 else (x if h == 12 or h == 14 else z)
    return ((u if (h & 1) == 0 else -u) + (v if (h & 2) == 0 else -v))
def noise(x, y, z):
    X, Y, Z = int(x) & 255, int(y) & 255, int(z) & 255
    x, y, z = x - int(x), y - int(y), z - int(z)
    u, v, w = fade(x), fade(y), fade(z)
    A = perm[X] + Y; AA = perm[A] + Z; AB = perm[A + 1] + Z
    B = perm[X + 1] + Y; BA = perm[B] + Z; BB = perm[B + 1] + Z
    return lerp(w, lerp(v, lerp(u, grad(perm[AA], x, y, z), grad(perm[BA], x-1, y, z)),
                         lerp(u, grad(perm[AB], x, y-1, z), grad(perm[BB], x-1, y-1, z))),
                 lerp(v, lerp(u, grad(perm[AA+1], x, y, z-1), grad(perm[BA+1], x-1, y, z-1)),
                         lerp(u, grad(perm[AB+1], x, y-1, z-1), grad(perm[BB+1], x-1, y-1, z-1))))

def fbm(x, y, octaves=4, lacunarity=2.0, gain=0.5):
    val = 0
    freq = 1.0
    amp = 1.0
    for _ in range(octaves):
        val += noise(x * freq, y * freq, 0) * amp
        freq *= lacunarity
        amp *= gain
    return val

# ==========================================
# GENERATORS
# ==========================================

def map_color(val, palette):
    # val is -1 to 1 approx, normalize to 0-1
    n = (val + 1) * 0.5
    n = max(0, min(1, n))
    idx = int(n * (len(palette) - 1))
    return palette[idx]

def gen_soft_cloud():
    img = Image.new('RGB', SIZE)
    pixels = img.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Soft broad noise
            v = fbm(x * 0.01, y * 0.01, octaves=3)
            pixels[x, y] = map_color(v, PALETTE_QINGLV)
    return img

def gen_brush_strokes():
    img = Image.new('RGB', SIZE)
    pixels = img.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Distorted noise to simulate strokes
            dx = fbm(x * 0.02, y * 0.02, octaves=2) * 20
            v = fbm((x + dx) * 0.03, (y + dx) * 0.03 + x*0.1, octaves=2)
            pixels[x, y] = map_color(v, PALETTE_QINGLV)
    return img

def gen_noise_felt():
    img = Image.new('RGB', SIZE)
    pixels = img.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # High freq noise
            v = noise(x * 0.2, y * 0.2, 0)
            # Mix with low freq
            v2 = noise(x * 0.01, y * 0.01, 10)
            pixels[x, y] = map_color(v * 0.3 + v2 * 0.7, PALETTE_QINGLV)
    return img

def gen_cellular_stylized():
    # Simple fake voronoi/cellular look using thresholded noise
    img = Image.new('RGB', SIZE)
    pixels = img.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            v = noise(x * 0.05, y * 0.05, 0)
            # Hard cuts
            if v > 0.2: c = PALETTE_QINGLV[4]
            elif v > -0.1: c = PALETTE_QINGLV[3]
            elif v > -0.4: c = PALETTE_QINGLV[2]
            else: c = PALETTE_QINGLV[1]
            pixels[x, y] = c
    return img

def main():
    variants = [
        ("Soft Cloud", gen_soft_cloud()),
        ("Brush Stroke", gen_brush_strokes()),
        ("Fine Felt", gen_noise_felt()),
        ("Cellular", gen_cellular_stylized())
    ]
    
    # Save Individual
    saved_paths = []
    for name, img in variants:
        path = f"{OUTPUT_DIR}\\variant_{name.lower().replace(' ', '_')}.png"
        img.save(path)
        saved_paths.append((name, img))
        print(f"Saved {name}")
        
    # Create Overview Grid
    overview = Image.new('RGB', (1024, 1024))
    overview.paste(saved_paths[0][1], (0, 0))
    overview.paste(saved_paths[1][1], (512, 0))
    overview.paste(saved_paths[2][1], (0, 512))
    overview.paste(saved_paths[3][1], (512, 512))
    
    # Draw Labels
    draw = ImageDraw.Draw(overview)
    # Naive text (if no font, just squares?) No, simple text needs font or just rely on file names.
    # We will just save the grid.
    
    grid_path = f"{OUTPUT_DIR}\\texture_variants_grid.png"
    overview.save(grid_path)
    print(f"Grid saved to {grid_path}")

if __name__ == "__main__":
    main()
