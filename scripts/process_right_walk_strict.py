
import os
import sys
from PIL import Image, ImageDraw

def flood_fill_transparency(img, tolerance=20):
    # Convert to RGBA
    img = img.convert("RGBA")
    width, height = img.size
    pixels = img.load()
    
    # Colors to treat as background (Checkerboard)
    # Usually White (255,255,255) and Grey (204,204,204) or similar
    # We will pick the color at (0,0) and use flood fill.
    
    # 1. Flood fill from (0,0)
    target_color = pixels[0,0]
    
    # Helper to check color match
    def match(c1, c2):
        return abs(c1[0]-c2[0]) < tolerance and \
               abs(c1[1]-c2[1]) < tolerance and \
               abs(c1[2]-c2[2]) < tolerance

    # BFS Flood Fill
    queue = [(0,0), (width-1, 0), (0, height-1), (width-1, height-1)]
    visited = set(queue)
    
    # Specific logic for Checkerboard:
    # Checkerboard has 2 colors. Flood fill might stop at the color boundary.
    # So we need to be aggressive.
    # If pixel is White-ish OR Grey-ish, remove it.
    
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            # Heuristic: If pixel is bright grayscale (checkerboard), remove it.
            # Character is mostly Blue/Dark.
            # Checkerboard: R=G=B, val > 150?
            if abs(r-g) < 10 and abs(g-b) < 10 and r > 180:
                pixels[x, y] = (0, 0, 0, 0) # Transparent
            
            # Also remove Pure White/Black if borders
            if a > 0 and (r > 250 and g > 250 and b > 250):
                pixels[x, y] = (0, 0, 0, 0)

    return img

def process_and_stitch():
    src_dir = r"E:\6e\ide开发版本\public\assets\玄士建模\玄士右走"
    out_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_side_strip.png"
    files = ["4.png", "3.png", "2.png", "1.png"]
    
    # Target Specs from Reference
    TGT_FRAME_W = 256
    TGT_FRAME_H = 512
    TGT_CHAR_H = 479 # Target height of character content
    TGT_FOOT_Y = 494 # Target bottom position of character content
    
    frames = []
    
    for f in files:
        p = os.path.join(src_dir, f)
        img = Image.open(p).convert("RGBA")
        
        # 1. Background Removal (Aggressive Checkerboard Removal)
        img = flood_fill_transparency(img)
        
        # 2. Crop Content
        bbox = img.getbbox()
        if not bbox:
            print(f"Warning: {f} appears empty after BG removal.")
            frames.append(Image.new("RGBA", (TGT_FRAME_W, TGT_FRAME_H)))
            continue
            
        char_img = img.crop(bbox)
        cw, ch = char_img.size
        
        # 3. Resize to match Reference Height
        # Scale factor
        scale = TGT_CHAR_H / ch
        new_w = int(cw * scale)
        new_h = int(ch * scale) # Should be ~479
        
        char_img = char_img.resize((new_w, new_h), Image.Resampling.LANCZOS)
        
        # 4. Place on Canvas
        canvas = Image.new("RGBA", (TGT_FRAME_W, TGT_FRAME_H), (0,0,0,0))
        
        # Center X
        dest_x = (TGT_FRAME_W - new_w) // 2
        
        # Align Feet Y
        # TGT_FOOT_Y is where the bottom of the image should be
        dest_y = TGT_FOOT_Y - new_h
        
        canvas.paste(char_img, (dest_x, dest_y))
        frames.append(canvas)
        print(f"Processed {f}: Resized to {new_w}x{new_h}, Placed at {dest_x},{dest_y}")

    # 5. Stitch
    strip = Image.new("RGBA", (TGT_FRAME_W * 4, TGT_FRAME_H))
    for i, fr in enumerate(frames):
        strip.paste(fr, (i * TGT_FRAME_W, 0))
        
    strip.save(out_path)
    print(f"Saved strip to {out_path} ({strip.size})")

if __name__ == "__main__":
    process_and_stitch()
