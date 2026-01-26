
import os
from PIL import Image

def is_background_color(pixel):
    r, g, b, a = pixel
    if a == 0: return True
    diff = max(abs(r-g), abs(g-b), abs(r-b))
    if diff > 15: return False 
    if r > 100: return True
    return False

def fix_back_walk():
    src_path = r"E:\6e\ide开发版本\public\assets\玄士建模\背面.png"
    out_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_back_strip.png"
    
    if not os.path.exists(src_path):
        print("Error: Source not found")
        return

    print(f"Processing {src_path}...")
    img = Image.open(src_path).convert("RGBA")
    
    # 1. Clean BG
    pixels = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            if is_background_color(pixels[x,y]):
                pixels[x,y] = (0, 0, 0, 0)
    
    # 2. Get content and Resize
    bbox = img.getbbox()
    if bbox:
        content = img.crop(bbox)
    else:
        content = img
        
    cw, ch = content.size
    
    # Target Height = 479 (from reference)
    target_h = 479
    scale = target_h / ch
    new_w = int(cw * scale)
    new_h = int(ch * scale)
    
    content = content.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    # 3. Create Frame
    frame_w = 256
    frame_h = 512
    # Foot Y = 494
    foot_y = 494
    
    frame = Image.new("RGBA", (frame_w, frame_h), (0,0,0,0))
    dx = (frame_w - new_w) // 2
    dy = foot_y - new_h
    if dy < 0: dy = 0
    
    frame.paste(content, (dx, dy))
    
    # 4. Stitch 4 frames
    strip = Image.new("RGBA", (frame_w * 4, frame_h))
    for i in range(4):
        strip.paste(frame, (i * frame_w, 0))
        
    strip.save(out_path)
    print(f"Fixed Strip saved to {out_path} ({strip.size})")

if __name__ == "__main__":
    fix_back_walk()
