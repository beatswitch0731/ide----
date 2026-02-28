from PIL import Image, ImageDraw, ImageColor
from collections import Counter
import random
import math

REF_PATH = r"E:\6e\ide开发版本\public\assets\山脉\草地.png"
OUTPUT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
SIZE = (200, 200)

def extract_palette(img_path, num_colors=5):
    try:
        img = Image.open(img_path).convert("RGB")
        # Resize small to aggregate colors
        small = img.resize((50, 50))
        # Quantize
        small = small.quantize(colors=num_colors)
        palette = small.getpalette()[:num_colors*3]
        colors = []
        for i in range(0, len(palette), 3):
            colors.append((palette[i], palette[i+1], palette[i+2]))
        # Sort by brightness
        colors.sort(key=lambda c: c[0]+c[1]+c[2])
        print(f"Extracted Palette: {colors}")
        return colors
    except Exception as e:
        print(f"Error reading ref: {e}")
        # Fallback Palette (Generic RPG Grass)
        return [
            (30, 60, 30),
            (50, 100, 50),
            (70, 140, 70),
            (100, 180, 100),
            (140, 220, 140)
        ]

# --- NOISE ---
perm = [random.randint(0, 255) for _ in range(512)]
def noise(x, y):
    xi = int(x) & 255; yi = int(y) & 255
    xf = x - int(x); yf = y - int(y)
    u = xf*xf*(3-2*xf); v = yf*yf*(3-2*yf)
    a = perm[xi]+yi; b = perm[xi+1]+yi
    return u*(v*grad(perm[a+1], xf, yf-1) + (1-v)*grad(perm[a], xf, yf)) + \
           (1-u)*(v*grad(perm[b+1], xf-1, yf-1) + (1-v)*grad(perm[b], xf-1, yf))
def grad(hash, x, y):
    h = hash & 3
    return (x if h&1==0 else -x) + (y if h&2==0 else -y)

def map_c(val, pal):
    val = max(0, min(1, val))
    idx = int(val * (len(pal)-1))
    return pal[idx] # No lerp for pixel/retro feel, use solid colors

def gen_variants():
    pal = extract_palette(REF_PATH)
    
    # 1. NOISE (Standard)
    # Just consistent noise using the palette
    img1 = Image.new('RGB', SIZE)
    pix1 = img1.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            n = (noise(x*0.1, y*0.1) + 1) * 0.5
            pix1[x,y] = map_c(n, pal)
    img1.save(OUTPUT_DIR + "\\match_noise.png")
    
    # 2. PATTERN (Dither/Check)
    img2 = Image.new('RGB', SIZE)
    pix2 = img2.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            n = (noise(x*0.05, y*0.05) + 1) * 0.5
            # Add check
            if (x+y)%2 == 0: n += 0.1
            pix2[x,y] = map_c(n, pal)
    img2.save(OUTPUT_DIR + "\\match_pattern.png")
    
    # 3. SMOOTH (Blurrier)
    img3 = Image.new('RGB', SIZE)
    pix3 = img3.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            n = (noise(x*0.03, y*0.03) + 1) * 0.5
            pix3[x,y] = map_c(n, pal)
    img3.save(OUTPUT_DIR + "\\match_smooth.png")
    
    # 4. GRAIN (High Freq)
    img4 = Image.new('RGB', SIZE)
    pix4 = img4.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            n = random.random()
            # bias towards middle colors
            n = (n + (noise(x*0.05, y*0.05)+1)*0.5 ) / 2
            pix4[x,y] = map_c(n, pal)
    img4.save(OUTPUT_DIR + "\\match_grain.png")

    # Grid
    grid = Image.new('RGB', (400, 400))
    grid.paste(img1, (0,0))
    grid.paste(img2, (200,0))
    grid.paste(img3, (0,200))
    grid.paste(img4, (200,200))
    grid.save(OUTPUT_DIR + "\\match_ref_grid.png")
    print("Done")

if __name__ == "__main__":
    gen_variants()
