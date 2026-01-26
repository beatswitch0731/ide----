
import os
from PIL import Image

def fix_back_walk_v2():
    src_path = r"E:\6e\ide开发版本\public\assets\玄士建模\背面.png"
    out_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_back_strip.png"
    
    if not os.path.exists(src_path):
        print("Error: Source not found")
        return

    print(f"Processing V2 {src_path}...")
    img = Image.open(src_path).convert("RGBA")
    w, h = img.size
    pixels = img.load()
    
    # Flood Fill Strategy
    # Background seems to be Brownish/Grayish Grid.
    # Robe is Blue.
    
    # Helper: Is this pixel clearly NOT Blue Robe?
    # Robe: R < B, G < B. 
    # BG: TL(86,73,65) -> R>G>B (Warm color).
    # So if pixel is Warm (R > B), it's likely background.
    # If pixel is Blue (B > R + 20), it's Robe.
    
    def is_likely_bg(px):
        r, g, b, a = px
        if a == 0: return True # Already transp
        
        # Color Heuristic
        # If Robe Blue: B should be dominant.
        if b > r + 10 and b > g + 10:
            return False # Keep Blue
            
        # If Skin: R > G > B, but usually very bright (250, 200, 150)
        # We need to be careful not to delete skin.
        # But skin is inside the robe usually for back view (Head).
        # We use BFS from corners, so we won't reach skin unless holes.
        
        return True # Remove non-blue things starting from edge

    # BFS from 4 corners
    queue = []
    visited = set()
    
    # Add border pixels
    for x in range(w):
        queue.append((x, 0))
        queue.append((x, h-1))
    for y in range(h):
        queue.append((0, y))
        queue.append((w-1, y))
        
    while queue:
        x, y = queue.pop(0)
        
        if (x, y) in visited: continue
        if x < 0 or x >= w or y < 0 or y >= h: continue
        
        visited.add((x, y))
        
        if is_likely_bg(pixels[x, y]):
            pixels[x, y] = (0, 0, 0, 0) # Erase
            
            # Add neighbors
            queue.append((x+1, y))
            queue.append((x-1, y))
            queue.append((x, y+1))
            queue.append((x, y-1))

    # Resize Phase (Same as before)
    bbox = img.getbbox()
    if not bbox:
        print("Error: Image is empty after cleaning!")
        return
        
    content = img.crop(bbox)
    cw, ch = content.size
    
    # Target Height 479
    target_h = 479
    scale = target_h / ch
    new_w = int(cw * scale)
    new_h = int(ch * scale)
    
    content = content.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    # Place in Frame
    frame_w = 256
    frame_h = 512
    foot_y = 494
    
    frame = Image.new("RGBA", (frame_w, frame_h), (0,0,0,0))
    dx = (frame_w - new_w) // 2
    dy = foot_y - new_h
    if dy < 0: dy = 0
    
    frame.paste(content, (dx, dy))
    
    # Stitch
    strip = Image.new("RGBA", (frame_w * 4, frame_h))
    for i in range(4):
        strip.paste(frame, (i * frame_w, 0))
        
    strip.save(out_path)
    print(f"Fixed Strip saved to {out_path}")

if __name__ == "__main__":
    fix_back_walk_v2()
