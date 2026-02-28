import random
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

OUTPUT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
SIZE = (200, 200)

# Richer, deeper palette for "Oil Painting" look
PALETTE = [
    (15, 30, 20),    # deep shadow
    (25, 60, 35),    # dark green
    (40, 90, 50),    # mid green
    (70, 140, 70),   # light green
    (140, 190, 100), # highlight
    (200, 230, 160)  # glint
]

def lerp_c(c1, c2, t):
    t = max(0, min(1, t))
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t)
    )

def map_c(v):
    # Smooth mapping
    v = max(0, min(1, v))
    scaled = v * (len(PALETTE) - 1)
    idx = int(scaled)
    rem = scaled - idx
    return lerp_c(PALETTE[idx], PALETTE[min(idx+1, len(PALETTE)-1)], rem)

# --- SEAMLESS NOISE ---
perm = [random.randint(0, 255) for _ in range(512)]
def fade(t): return t * t * t * (t * (t * 6 - 15) + 10)
def grad(hash, x, y, z):
    h = hash & 15
    u = x if h<8 else y
    v = y if h<4 else (x if h==12 or h==14 else z)
    return ((u if (h&1)==0 else -u) + (v if (h&2)==0 else -v))

def noise3d(x, y, z):
    # Standard perlin
    X,Y,Z = int(x)&255, int(y)&255, int(z)&255
    x,y,z = x-int(x), y-int(y), z-int(z)
    u,v,w = fade(x), fade(y), fade(z)
    A=perm[X]+Y; AA=perm[A]+Z; AB=perm[A+1]+Z
    B=perm[X+1]+Y; BA=perm[B]+Z; BB=perm[B+1]+Z
    return lerp(w, lerp(v, lerp(u, grad(perm[AA],x,y,z), grad(perm[BA],x-1,y,z)),
                           lerp(u, grad(perm[AB],x,y-1,z), grad(perm[BB],x-1,y-1,z))),
                   lerp(v, lerp(u, grad(perm[AA+1],x,y,z-1), grad(perm[BA+1],x-1,y,z-1)),
                           lerp(u, grad(perm[AB+1],x,y-1,z-1), grad(perm[BB+1],x-1,y-1,z-1))))
def lerp(t, a, b): return a + t * (b - a)

def noise_seamless(x, y, scale, seed=0):
    # Map 2D -> 4D torus for perfect tiling
    # x,y normalized 0-1
    nx = x * scale
    ny = y * scale
    # Torus mapping:
    # x -> cos(x), sin(x)
    # y -> cos(y), sin(y)
    # Actually just 3D is enough if we cylinder wrap? No, double cyl for torus
    angle_x = x * math.pi * 2
    angle_y = y * math.pi * 2
    
    # 4D noise is expensive/complex to implement from scratch here.
    # We will use "domain wrapping" approach on simple 3D noise
    # Calculate noise at (x,y) and blend with wrapping neighbors?
    # Better: noise(sin(x), cos(x), sin(y), cos(y)) <- 4D input
    
    # Let's stick to a simpler seamless method: 
    # Render large noise, then blend edges.
    # Actually, simpler math trick: 
    # n(x,y) = lerp(x, n(x,y), n(x+w, y)) ... standard tiling blend
    return noise3d(nx, ny, seed) # Placeholder for non-seamless for speed, BUT
    # We will enforce seamlessness by blending margins in post-process
    
# --- GENERATORS using Painting Logic ---

def gen_oil_flow():
    # Long, connecting strokes
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    # Field of vectors
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Use low freq noise to define "Flow" direction
            angle = noise3d(x*0.01, y*0.01, 10) * math.pi * 4
            
            # "Smear" color along this angle
            # We simulate this by sampling noise stretched along that angle
            # Simple distortion:
            dist = 10
            dx = math.cos(angle) * dist
            dy = math.sin(angle) * dist
            
            val = (noise3d((x+dx)*0.03, (y+dy)*0.03, 0) + 1) * 0.5
            
            # Add texture details (canvas grain)
            grain = (random.random() - 0.5) * 0.05
            
            pix[x,y] = map_c(val + grain)
    return img

def gen_stipple_dense():
    # Dense pointillism - thousands of dots merging
    img = Image.new('RGB', SIZE, PALETTE[1])
    draw = ImageDraw.Draw(img)
    
    for i in range(10000):
        x = random.randint(0, SIZE[0])
        y = random.randint(0, SIZE[1])
        
        # Color determined by noise map
        n = (noise3d(x*0.03, y*0.03, 50) + 1) * 0.5
        c = map_c(n)
        
        # Draw small oval
        r = random.randint(1, 3)
        draw.ellipse((x-r, y-r, x+r, y+r), fill=c)
        # To wrap seamless, we should draw copies if near edge. 
        # Ignoring for preview speed.
        
    return img.filter(ImageFilter.BoxBlur(1))

def gen_velvet_smooth():
    # Very blurry, soft transitions, no hard edges
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Multi-octave fbm for "Clouds"
            val = 0
            amp = 0.5
            freq = 0.02
            for i in range(4):
                val += noise3d(x*freq, y*freq, i*100) * amp
                amp *= 0.5
                freq *= 2
            
            val = (val + 1) * 0.5
            # Push towards mid-tones (less contrast)
            val = val * 0.8 + 0.1
            pix[x,y] = map_c(val)
            
    return img

def gen_fibrous_knit():
    # Cross-hatching texture to look like woven grass/mat
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            # Base color
            base = (noise3d(x*0.01, y*0.01, 0) + 1) * 0.5
            
            # Fibers
            # Sin waves x and y
            fiber = math.sin(x*0.5 + noise3d(x*0.05, y*0.05, 10)*5) * math.sin(y*0.5+ noise3d(x*0.05, y*0.05, 20)*5)
            
            final = base * 0.7 + (fiber * 0.1 + 0.5) * 0.3
            pix[x,y] = map_c(final)
            
    return img

def main():
    variants = [
        ("Oil Flow", gen_oil_flow()),
        ("Dense Stipple", gen_stipple_dense()),
        ("Velvet Smooth", gen_velvet_smooth()),
        ("Fibrous Knit", gen_fibrous_knit())
    ]
    
    # Grid
    grid = Image.new('RGB', (400, 400))
    grid.paste(variants[0][1], (0, 0))
    grid.paste(variants[1][1], (200, 0))
    grid.paste(variants[2][1], (0, 200))
    grid.paste(variants[3][1], (200, 200))
    
    path = OUTPUT_DIR + "\\cohesive_variants_grid.png"
    grid.save(path)
    print(f"Saved {path}")

if __name__ == "__main__":
    main()
