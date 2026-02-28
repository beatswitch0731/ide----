import random
import math
from PIL import Image, ImageDraw

OUTPUT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
SIZE = (200, 200)

# Reference Palette (Fresh Minty Green)
PALETTE = [
    (40, 90, 60),    # Deepest Shadow (Dark Forest)
    (62, 137, 72),   # Shadow Patch (Reference dark patches)
    (99, 199, 77),   # Base Light (Reference main bright green)
    (140, 220, 120)  # Highlight (Sunlit spots)
]

# --- SIMPLIFIED NOISE ---
perm = [random.randint(0, 255) for _ in range(512)]
def fade(t): return t * t * t * (t * (t * 6 - 15) + 10)
def lerp(a, b, t): return a + (b - a) * t
def grad(hash, x, y, z):
    h = hash & 15
    u = x if h<8 else y
    v = y if h<4 else (x if h==12 or h==14 else z)
    return ((u if (h&1)==0 else -u) + (v if (h&2)==0 else -v))

def noise(x, y, z):
    X,Y,Z = int(x)&255, int(y)&255, int(z)&255
    x,y,z = x-int(x), y-int(y), z-int(z)
    u,v,w = fade(x), fade(y), fade(z)
    A=perm[X]+Y; AA=perm[A]+Z; AB=perm[A+1]+Z
    B=perm[X+1]+Y; BA=perm[B]+Z; BB=perm[B+1]+Z
    return lerp(w, lerp(v, lerp(u, grad(perm[AA],x,y,z), grad(perm[BA],x-1,y,z)),
                           lerp(u, grad(perm[AB],x,y-1,z), grad(perm[BB],x-1,y-1,z))),
                   lerp(v, lerp(u, grad(perm[AA+1],x,y,z-1), grad(perm[BA+1],x-1,y,z-1)),
                           lerp(u, grad(perm[AB+1],x,y-1,z-1), grad(perm[BB+1],x-1,y-1,z-1))))

def fbm(x, y, octaves=4, freq=0.02):
    v = 0
    amp = 1.0
    for _ in range(octaves):
        v += noise(x*freq, y*freq, 0) * amp
        amp *= 0.5
        freq *= 2
    return v

# --- GENERATORS ---

def gen_patchy_base():
    # 1. Large, distinct color patches (The "Zelda Minish Cap" look)
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Low frequency noise for big shapes
            val = fbm(x, y, octaves=2, freq=0.03)
            
            # Hard Thresholding (Quantization)
            if val < -0.2: c = PALETTE[0]
            elif val < 0.2: c = PALETTE[1]
            elif val < 0.6: c = PALETTE[2]
            else: c = PALETTE[3]
            
            pix[x,y] = c
    return img

def gen_dithered_patches():
    # 2. Patches but with pixel dithering at edges
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            val = fbm(x, y, octaves=2, freq=0.03)
            
            # Add Bayer-like dither pattern
            dither = ((x % 2) - (y % 2)) * 0.1
            val += dither
            
            if val < -0.2: c = PALETTE[0]
            elif val < 0.2: c = PALETTE[1]
            elif val < 0.6: c = PALETTE[2]
            else: c = PALETTE[3]
            
            pix[x,y] = c
    return img

def gen_pixel_geometric():
    # 3. Square-ish shapes, tech/digital feel
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    # Block size 4
    for bx in range(0, SIZE[0], 4):
        for by in range(0, SIZE[1], 4):
            # Sample center
            val = fbm(bx, by, octaves=1, freq=0.04)
            
            # Decide color based on probability to make it look scattered
            if val < 0.0: c = PALETTE[1]
            elif val < 0.5: c = PALETTE[2]
            else: c = PALETTE[3]
            
            # Fill block
            for dx in range(4):
                for dy in range(4):
                    if bx+dx < SIZE[0] and by+dy < SIZE[1]:
                        pix[bx+dx, by+dy] = c
    
    return img

def gen_sparse_tufts():
    # 4. Base Patches + Tiny geometric details (like the ref image background squares)
    img = gen_patchy_base()
    draw = ImageDraw.Draw(img)
    
    # Add random faint squares
    for _ in range(50):
        x = random.randint(0, SIZE[0])
        y = random.randint(0, SIZE[1])
        c_idx = random.randint(0, 2)
        
        # Rect pattern
        draw.rectangle((x, y, x+3, y+3), fill=PALETTE[c_idx])
        # Sometimes a little L shape
        if random.random() > 0.5:
             draw.rectangle((x+4, y, x+6, y+2), fill=PALETTE[c_idx])

    return img

def main():
    variants = [
        ("Classic Patches", gen_patchy_base()),
        ("Dithered Edge", gen_dithered_patches()),
        ("Blocky Geo", gen_pixel_geometric()),
        ("Patches + Detail", gen_sparse_tufts())
    ]
    
    # Grid
    grid = Image.new('RGB', (400, 400))
    grid.paste(variants[0][1], (0, 0))
    grid.paste(variants[1][1], (200, 0))
    grid.paste(variants[2][1], (0, 200))
    grid.paste(variants[3][1], (200, 200))
    
    path = OUTPUT_DIR + "\\pixel_patch_variants.png"
    grid.save(path)
    print(f"Saved {path}")

if __name__ == "__main__":
    main()
