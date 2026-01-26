
import os
from PIL import Image

def fix_back_walk_final():
    src_path = r"E:\6e\ide开发版本\public\assets\玄士建模\背面.png"
    out_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_back_strip.png"
    
    if not os.path.exists(src_path):
        print("Error: Source not found")
        return

    print(f"Processing FINAL {src_path}...")
    img = Image.open(src_path).convert("RGBA")
    w, h = img.size
    pixels = img.load()
    
    # Heuristic:
    # Character (Back) = Hair (Black/Neutral) + Robe (Blue/Cool).
    # Background = Grid (Beige/Brown/Warm).
    #
    # Logic:
    # Background if (Red > Blue).
    # Character if (Blue >= Red) [Blue Robe or Black Hair].
    #
    # Safety margin: Background usually has R significantly higher than B.
    # Hair (30,30,30) has diff 0.
    # Let's say: IsBg if (R > B + 2).
    
    def is_bg(px):
        r, g, b, a = px
        if a == 0: return True
        
        # If Blue is NOT dominant (Warm color)
        # Check diff
        if r > b + 2:
            return True # Warm color -> BG
            
        return False # Cool/Neutral color -> Character

    # Flood Fill from border
    queue = []
    visited = set()
    
    for x in range(w):
        queue.append((x, 0))
        queue.append((x, h-1))
    for y in range(h):
        queue.append((0, y))
        queue.append((w-1, y))
        
    while queue:
        x, y = queue.pop(0)
        
        if (x, y) in visited: continue
        if x<0 or x>=w or y<0 or y>=h: continue
        visited.add((x, y))
        
        # Check logic
        if is_bg(pixels[x,y]):
            pixels[x,y] = (0,0,0,0) # Kill
            
            # Spread 4-way
            queue.append((x+1, y))
            queue.append((x-1, y))
            queue.append((x, y+1))
            queue.append((x, y-1))

    # Resize Phase
    bbox = img.getbbox()
    if not bbox: content = img
    else: content = img.crop(bbox)
    
    cw, ch = content.size
    target_h = 479
    scale = target_h / ch
    new_w = int(cw * scale)
    new_h = int(ch * scale)
    content = content.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    # Place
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
    fix_back_walk_final()
