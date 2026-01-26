
import os
from PIL import Image

def is_background_color(pixel, tolerance=25):
    """
    Check if a pixel matches the Checkerboard pattern (White or Grey).
    Checkerboard usually:
    White: (255, 255, 255)
    Grey: (204, 204, 204) or similar (often 192, 211, etc)
    
    Condition: R, G, B should be close to each other (Grayscale).
    And Value should be high (Bright).
    """
    r, g, b, a = pixel
    if a == 0: return True # Already transparent
    
    # Check if Grayscale (R~=G~=B)
    diff = max(abs(r-g), abs(g-b), abs(r-b))
    if diff > 15: return False # Not grayscale (likely Color/Character)
    
    # It is Grayscale. Is it White or Light Grey?
    # White > 240
    # Light Grey > 150
    if r > 150:
        return True
        
    return False

def aggressive_flood_fill(img):
    """
    Starts from edges and removes anything that looks like background color.
    stops when it hits color.
    """
    img = img.convert("RGBA")
    w, h = img.size
    pixels = img.load()
    
    queue = []
    visited = set()
    
    # Initialize queue with border pixels
    # Top/Bottom rows
    for x in range(w):
        queue.append((x, 0))
        queue.append((x, h-1))
    # Left/Right cols
    for y in range(h):
        queue.append((0, y))
        queue.append((w-1, y))
        
    # BFS
    while queue:
        x, y = queue.pop(0)
        
        if (x, y) in visited: continue
        if x < 0 or x >= w or y < 0 or y >= h: continue
        visited.add((x, y))
        
        pixel = pixels[x, y]
        
        # If it is background, remove it and iterate neighbors
        if is_background_color(pixel):
            pixels[x, y] = (0, 0, 0, 0) # Make transparent
            
            # Add neighbors
            queue.append((x+1, y))
            queue.append((x-1, y))
            queue.append((x, y+1))
            queue.append((x, y-1))
            
    return img

def process_advanced():
    src_dir = r"E:\6e\ide开发版本\public\assets\玄士建模\玄士右走"
    out_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_side_strip.png"
    files = ["4.png", "3.png", "2.png", "1.png"]
    
    # Ref Specs
    TGT_FRAME_W = 256
    TGT_FRAME_H = 512
    TGT_MAX_CONTENT_H = 479 # Max height allowed for character
    TGT_FOOT_Y = 494
    
    processed_imgs = []
    
    # 1. First Pass: Remove BG and Find Global Max BBox
    max_h = 0
    raw_images = []
    
    print("--- Phase 1: Cleaning & Analyzing ---")
    for f in files:
        p = os.path.join(src_dir, f)
        img = Image.open(p).convert("RGBA")
        
        # Aggressive BG Removal
        img = aggressive_flood_fill(img)
        
        bbox = img.getbbox()
        if bbox:
            content_h = bbox[3] - bbox[1]
            if content_h > max_h:
                max_h = content_h
            raw_images.append((img, bbox))
        else:
            print(f"Warning: {f} is empty")
            raw_images.append((img, None))

    if max_h == 0:
        print("Error: No content found")
        return

    # 2. Determine Global Scale
    # We want the LARGEST frame to fit into TGT_MAX_CONTENT_H
    # This ensures consistent scale for all frames.
    global_scale = TGT_MAX_CONTENT_H / max_h
    print(f"Global Scale determined: {global_scale:.3f} (Max Source H: {max_h} -> {TGT_MAX_CONTENT_H})")
    
    # 3. Second Pass: Resize and Place
    print("--- Phase 2: Stitching ---")
    strip = Image.new("RGBA", (TGT_FRAME_W * 4, TGT_FRAME_H))
    
    for i, (img, bbox) in enumerate(raw_images):
        if not bbox: continue
        
        # Crop to content
        content = img.crop(bbox)
        cw, ch = content.size
        
        # Apply Global Scale
        new_w = int(cw * global_scale)
        new_h = int(ch * global_scale)
        
        content = content.resize((new_w, new_h), Image.Resampling.LANCZOS)
        
        # Calculate Position
        # Center horizontally
        dx = (TGT_FRAME_W - new_w) // 2
        
        # Align Bottom (Foot)
        dy = TGT_FOOT_Y - new_h
        
        # Verify dy
        if dy < 0: dy = 0 # Safety
        
        # Paste into strip slot
        strip_x = i * TGT_FRAME_W
        strip.paste(content, (strip_x + dx, dy))
        
    strip.save(out_path)
    print(f"Done. Saved to {out_path}")

if __name__ == "__main__":
    process_advanced()
