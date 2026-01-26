
from PIL import Image
import os

def normalize_assets():
    base_dir = r"E:\6e\ide开发版本\public\assets"
    
    # 1. Process Front/Back Strips (Crop Ghost Top)
    for name in ["walk_front_strip.png", "walk_back_strip.png"]:
        path = os.path.join(base_dir, "玄士建模/processed", name)
        if os.path.exists(path):
            img = Image.open(path)
            w, h = img.size
            if h == 1024:
                # Crop Bottom Half
                print(f"Cropping {name} Top Half (Ghost removal)...")
                clean_img = img.crop((0, h//2, w, h)) # Keep 512-1024
                clean_img.save(path)
                print(f"Saved {name} as {clean_img.size}")
            else:
                print(f"Skipping {name}, height {h} is not 1024 (maybe already cleaned?)")
        else:
            print(f"Missing {name}")

    # 2. Process Magic Circle (Normalize Grid)
    # Target: 5 cols, 6 rows.
    # Current: 1024x1024.
    # Goal: Resize to nearest integer multiple OR standard size.
    # Let's target 256x256 per frame -> 1280 x 1536.
    vfx_path = os.path.join(base_dir, "vfx", "magic_circle.png")
    if os.path.exists(vfx_path):
        img = Image.open(vfx_path)
        w, h = img.size
        target_w = 256 * 5 # 1280
        target_h = 256 * 6 # 1536
        
        if w != target_w or h != target_h:
            print(f"Resizing Magic Circle from {w}x{h} to {target_w}x{target_h} (Standard 5x6 Grid)...")
            img = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
            img.save(vfx_path)
            print(f"Saved Magic Circle as {target_w}x{target_h}")
        else:
            print("Magic Circle already normalized.")

if __name__ == "__main__":
    try:
        normalize_assets()
    except Exception as e:
        print(f"Error: {e}")
