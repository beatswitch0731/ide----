import random
import math
from PIL import Image, ImageDraw, ImageFilter

OUTPUT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
SIZE = (200, 200)

# Vivid "Xuanmen" Green Palette
PALETTE = [
    (13, 38, 28),    # Deep Shadow (Ink)
    (22, 69, 48),    # Dark Green
    (48, 107, 68),   # Base Green
    (89, 156, 95),   # Vibrant Grass
    (162, 207, 116), # Sunlight Lime
    (218, 237, 182)  # Pale Highlight
]

def lerp_color(c1, c2, t):
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t)
    )

def get_color(v):
    v = max(0, min(1, v))
    idx = v * (len(PALETTE) - 1)
    i = int(idx)
    t = idx - i
    return lerp_color(PALETTE[i], PALETTE[min(i+1, len(PALETTE)-1)], t)

# --- NOISE FUNCTIONS ---
perm = [random.randint(0, 255) for _ in range(512)]
def fade(t): return t * t * t * (t * (t * 6 - 15) + 10)
def grad(hash_val, x, y):
    h = hash_val & 15
    u = x if h < 8 else y
    v = y if h < 4 else (x if h==12 or h==14 else 0) 
    return ((u if (h&1)==0 else -u) + (v if (h&2)==0 else -v))
def noise2d(x, y):
    X, Y = int(x) & 255, int(y) & 255
    x, y = x - int(x), y - int(y)
    u, v = fade(x), fade(y)
    A = perm[X]+Y; B = perm[X+1]+Y
    return (1-v)*( (1-u)*grad(perm[A], x, y) + u*grad(perm[B], x-1, y) ) + \
           v*( (1-u)*grad(perm[A+1], x, y-1) + u*grad(perm[B+1], x-1, y-1) )

def fbm(x, y, octaves=4):
    v = 0; amp = 1; freq = 1; max_v = 0
    for _ in range(octaves):
        v += noise2d(x*freq, y*freq)*amp
        max_v += amp
        amp *= 0.5; freq *= 2
    return v / max_v

# --- GENERATORS ---

def gen_organic_patches():
    # Simulation of mossy/grassy patches using domain warped noise
    img = Image.new('RGB', SIZE)
    pix = img.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Domain Warping
            nx = x * 0.02
            ny = y * 0.02
            q = fbm(nx, ny)
            r = fbm(nx + q + 10, ny + q + 10)
            
            # Base value
            val = fbm(nx + r, ny + r)
            
            # Sharpen contrast
            val = (val + 1) * 0.5 # 0-1
            val = val * val * (3 - 2 * val) # Smoothstep
            
            pix[x,y] = get_color(val * 0.9 + 0.1)
    return img

def gen_flow_field():
    # Simulation of wind-blown grass blades
    img = Image.new('RGB', SIZE, PALETTE[1])
    draw = ImageDraw.Draw(img)
    
    # Draw thousands of tiny translucent strokes along a flow field
    for _ in range(3000):
        cx = random.randint(0, SIZE[0])
        cy = random.randint(0, SIZE[1])
        
        # Get angle from noise
        angle = noise2d(cx*0.01, cy*0.01) * math.pi * 4
        length = 4 + random.random() * 6
        
        ex = cx + math.cos(angle) * length
        ey = cy + math.sin(angle) * length
        
        # Color based on position variation
        c_val = (noise2d(cx*0.02, cy*0.02) + 1) * 0.5
        col = get_color(c_val)
        
        # Add opacity
        draw.line((cx, cy, ex, ey), fill=col, width=1)
        
    return img

def gen_artistic_voronoi():
    # Simulation of water-color like cells
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    points = []
    for _ in range(40):
        points.append({
            'x': random.randint(0, SIZE[0]),
            'y': random.randint(0, SIZE[1]),
            'c': random.random()
        })
        
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Find 2 closest points
            d1 = d2 = 99999
            p1 = None
            for p in points:
                d = math.hypot(x - p['x'], y - p['y'])
                if d < d1:
                    d2 = d1; d1 = d
                    p1 = p
                elif d < d2:
                    d2 = d
            
            # Blend based on distance
            f = d1 / (d1 + d2 + 0.1) # 0 to 0.5
            val = p1['c'] + (noise2d(x*0.05, y*0.05) * 0.2)
            pix[x,y] = get_color(val)
            
    # Blur to soften edges
    img = img.filter(ImageFilter.GaussianBlur(1))
    return img

def gen_layered_depth():
    # Layering shadows and highlights for depth
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Base texture
            n_base = (fbm(x*0.03, y*0.03) + 1) * 0.5
            
            # Detail texture
            n_detail = (fbm(x*0.1, y*0.1) + 1) * 0.5
            
            # Combine
            final = n_base * 0.7 + n_detail * 0.3
            
            # Vignette/Shadows in corners of tiles? No, seamless needs evenness
            # Just push contrast
            final = pow(final, 0.8) 
            
            pix[x,y] = get_color(final)
    return img

def main():
    variants = [
        ("Organic Patch", gen_organic_patches()),
        ("Wind Flow", gen_flow_field()),
        ("Watercolor", gen_artistic_voronoi()),
        ("Deep Layer", gen_layered_depth())
    ]
    
    # Grid
    grid = Image.new('RGB', (400, 400))
    grid.paste(variants[0][1], (0, 0))
    grid.paste(variants[1][1], (200, 0))
    grid.paste(variants[2][1], (0, 200))
    grid.paste(variants[3][1], (200, 200))
    
    path = OUTPUT_DIR + "\\hybrid_variants_grid.png"
    grid.save(path)
    print(f"Saved {path}")

if __name__ == "__main__":
    main()
