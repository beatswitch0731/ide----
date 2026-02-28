import random
import math
from PIL import Image

OUTPUT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
SIZE = (200, 200) # User requested 200x200 uses, let's match that exactly for preview

PALETTE = [
    (30, 58, 31), (54, 88, 62), (74, 124, 89), 
    (115, 163, 102), (167, 201, 87)
]

def map_c(v):
    v = max(0, min(1, v))
    idx = int(v * 4)
    return PALETTE[idx]

def gen_variants():
    # 1. SOFT
    img1 = Image.new('RGB', SIZE)
    pix1 = img1.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Simple plasma
            v = (math.sin(x*0.05) + math.sin(y*0.05) + 2) / 4.0
            pix1[x, y] = map_c(v)
    img1.save(OUTPUT_DIR + "\\variant_soft.png")

    # 2. BRUSH
    img2 = Image.new('RGB', SIZE)
    pix2 = img2.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Directional
            v = (math.sin((x+y)*0.1) + 1) / 2.0
            pix2[x, y] = map_c(v)
    img2.save(OUTPUT_DIR + "\\variant_brush.png")

    # 3. NOISE
    img3 = Image.new('RGB', SIZE)
    pix3 = img3.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            v = random.random()
            pix3[x, y] = map_c(v)
    img3.save(OUTPUT_DIR + "\\variant_noise.png")

    # 4. CELL
    img4 = Image.new('RGB', SIZE)
    pix4 = img4.load()
    for x in range(0, SIZE[0], 4):
        for y in range(0, SIZE[1], 4):
            c = map_c(random.random())
            for dx in range(4):
                for dy in range(4):
                    if x+dx < SIZE[0] and y+dy < SIZE[1]:
                        pix4[x+dx, y+dy] = c
    img4.save(OUTPUT_DIR + "\\variant_cell.png")

    # Grid
    grid = Image.new('RGB', (400, 400))
    grid.paste(img1, (0,0))
    grid.paste(img2, (200,0))
    grid.paste(img3, (0,200))
    grid.paste(img4, (200,200))
    grid.save(OUTPUT_DIR + "\\texture_variants_grid.png")
    print("Done")

if __name__ == "__main__":
    gen_variants()
