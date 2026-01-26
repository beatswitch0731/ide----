
import os
from PIL import Image

def is_background_color(pixel):
    """
    Strict Background Checker.
    Removes anything that looks like the Checkerboard (White or Gray).
    Target: Bright Grayscale pixels.
    """
    r, g, b, a = pixel
    if a == 0: return True

    # Check for Grayscale-ness (R, G, B match)
    # A true checkerboard is perfectly gray. But allowing small noise.
    diff = max(abs(r-g), abs(g-b), abs(r-b))
    
    # If it has COLOR (diff > 15), it's likely parts of the gold/skin/blue robe. Keep it.
    if diff > 15: 
        return False 
        
    # If it is Grayscale (diff <= 15):
    # Check Brightness. 
    # Black hair (R<50) should be kept.
    # White background (R>240) -> REMOVE
    # Grey background (R~204) -> REMOVE
    # Light Grey background -> REMOVE
    
    if r > 100: # Remove any Gray that is brighter than Dark Gray
        return True
        
    return False

def clean_and_process():
    src_dir = r"E:\6e\ide开发版本\public\assets\玄士建模\玄士右走"
    out_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_side_strip.png"
    files = ["4.png", "3.png", "2.png", "1.png"]
    
    # Standard Specs
    TGT_FRAME_W = 256
    TGT_FRAME_H = 512
    TGT_FOOT_Y = 494
    
    # We use the previously calculated scale 1.22
    # Or recalculate it if we want to be safe?
    # Let's assume 1.22 was correct for height matching (479px).
    # But let's re-verify per image to ensure head size consistency.
    TGT_CHAR_H = 479
    
    frames = []
    
    # First pass: Load and Clean
    cleaned_images = []
    max_h = 0
    
    print("Processing with STRICT Background Removal...")
    
    for f in files:
        p = os.path.join(src_dir, f)
        img = Image.open(p).convert("RGBA")
        pixels = img.load()
        w, h = img.size
        
        # Pixel-by-Pixel Cleaning
        for y in range(h):
            for x in range(w):
                if is_background_color(pixels[x,y]):
                    pixels[x,y] = (0, 0, 0, 0)
                    
        # Find content BBox
        bbox = img.getbbox()
        if bbox:
            cleaned_images.append((img, bbox))
            ch = bbox[3] - bbox[1]
            if ch > max_h: max_h = ch
        else:
            cleaned_images.append((img, None))

    # Calculate Scale
    # If max_h is from the "tallest" pose
    scale = TGT_CHAR_H / max_h
    print(f"Scale Factor: {scale:.3f}")

    # Stitching
    strip = Image.new("RGBA", (TGT_FRAME_W * 4, TGT_FRAME_H))
    
    for i, (img, bbox) in enumerate(cleaned_images):
        if not bbox: continue
        
        content = img.crop(bbox)
        cw, ch = content.size
        
        new_w = int(cw * scale)
        new_h = int(ch * scale)
        
        content = content.resize((new_w, new_h), Image.Resampling.LANCZOS)
        
        dx = (TGT_FRAME_W - new_w) // 2
        dy = TGT_FOOT_Y - new_h
        
        if dy < 0: dy = 0
        
        strip.paste(content, (i * TGT_FRAME_W + dx, dy))
        
    strip.save(out_path)
    print(f"Saved CLEAN strip to {out_path}")

if __name__ == "__main__":
    clean_and_process()
