import random
import math
from PIL import Image, ImageDraw, ImageFilter

OUTPUT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
SIZE = (200, 200)

PALETTE = [
    (20, 45, 25),    # Shadows
    (35, 80, 40),    # Dark Base
    (60, 115, 65),   # Mid
    (95, 160, 90),   # Light
    (150, 200, 120)  # Highlight
]

def lerp_color(c1, c2, t):
    t = max(0, min(1, t))
    return (
        int(c1[0] + (c2[0] - c1[0]) * t),
        int(c1[1] + (c2[1] - c1[1]) * t),
        int(c1[2] + (c2[2] - c1[2]) * t)
    )

def gen_linear_blades():
    # Style 1: Sharp, vertical-ish short blades (Classic "Grass Texture")
    img = Image.new('RGB', SIZE, PALETTE[1])
    draw = ImageDraw.Draw(img)
    
    # Fill background with subtle noise first
    pix = img.load()
    for x in range(SIZE[0]):
        for y in range(SIZE[1]):
            if random.random() > 0.5:
                pix[x,y] = PALETTE[2]

    # Draw thousands of blades
    for i in range(8000):
        x = random.randint(0, SIZE[0])
        y = random.randint(0, SIZE[1])
        
        # Blade properties
        height = random.randint(4, 8)
        lean = random.randint(-2, 2)
        width = 1
        
        # Color variety
        c_idx = random.randint(2, 4)
        col = PALETTE[c_idx]
        
        # Draw line
        draw.line((x, y, x + lean, y - height), fill=col, width=width)
        
    return img

def gen_windy_stripes():
    # Style 2: Long, flowing horizontal-ish streaks (Wind Swept)
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    for y in range(SIZE[1]):
        for x in range(SIZE[0]):
            # Base logic: Sin waves distorted by noise
            # Stripe frequency
            stripe = math.sin(x * 0.1 + y * 0.2) 
            # Add detail noise
            noise = random.random() * 0.5
            val = (stripe + 1) * 0.4 + noise * 0.4
            
            # Map to color
            c_idx = int(val * 4)
            c_idx = max(0, min(4, c_idx))
            
            # Blending to make it look painted
            pix[x,y] = PALETTE[c_idx]
            
    # Directional Blur to emphasize "Stripes"
    # Simple manual blur
    return img
    # Since PIL MotionBlur is limited, we rely on the generation pattern

def gen_layered_thatch():
    # Style 3: Cross-hatching blades (Thick grass)
    img = Image.new('RGB', SIZE, PALETTE[1])
    draw = ImageDraw.Draw(img)
    
    for layer in range(3):
        # Darker layers first, lighter on top
        start_c = 1 + layer
        end_c = 2 + layer
        if end_c > 4: end_c = 4
        
        for i in range(4000):
            x = random.randint(-10, SIZE[0]+10)
            y = random.randint(-10, SIZE[1]+10)
            
            angle = math.radians(-45 if layer % 2 == 0 else 45) + (random.random() - 0.5) * 0.5
            length = random.randint(6, 12)
            
            ex = x + math.cos(angle) * length
            ey = y + math.sin(angle) * length
            
            col = PALETTE[random.randint(start_c, end_c)]
            draw.line((x, y, ex, ey), fill=col, width=1)
            
    return img

def gen_detailed_grain():
    # Style 4: High frequency vertical noise (Realistic Grain)
    img = Image.new('RGB', SIZE)
    pix = img.load()
    
    for x in range(SIZE[0]):
        # Column coherency
        col_seed = random.random()
        for y in range(SIZE[1]):
            # Vertical variation is slow, Horizontal is fast
            n_val = (math.sin(x * 0.8) + math.sin(y * 0.1 + x*0.1)) * 0.5 + 0.5
            # Add detail
            n_val += (random.random() - 0.5) * 0.3
            
            idx = int(n_val * 4.5)
            idx = max(0, min(4, idx))
            pix[x,y] = PALETTE[idx]
            
    return img

def main():
    variants = [
        ("Linear Blades", gen_linear_blades()),
        ("Windy Stripes", gen_windy_stripes()),
        ("Layered Thatch", gen_layered_thatch()),
        ("Vertical Grain", gen_detailed_grain())
    ]
    
    # Grid
    grid = Image.new('RGB', (400, 400))
    grid.paste(variants[0][1], (0, 0))
    grid.paste(variants[1][1], (200, 0))
    grid.paste(variants[2][1], (0, 200))
    grid.paste(variants[3][1], (200, 200))
    
    path = OUTPUT_DIR + "\\striped_variants_grid.png"
    grid.save(path)
    print(f"Saved {path}")

if __name__ == "__main__":
    main()
