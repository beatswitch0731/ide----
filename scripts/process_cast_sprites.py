
import os
from PIL import Image, ImageOps
from rembg import remove, new_session
import numpy as np

def process_cast_sprites():
    # Source image path (Artifact from previous step)
    # Note: Use the path returned by the generate_image tool
    src_path = r"C:/Users/rust1/.gemini/antigravity/brain/c0ffbafb-6162-4136-839e-6da93a9fbf75/mystic_scholar_cast_poses_consistent_1769359206003.png"
    
    # Output directory
    base_dir = r"e:\6e\ide开发版本\public\assets\玄士建模"
    output_dir = os.path.join(base_dir, "processed")
    
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
        
    print(f"Processing cast sprites from {src_path}...")
    
    if not os.path.exists(src_path):
        print(f"Error: Source file not found at {src_path}")
        return

    try:
        # 1. Load and Remove Background
        print("Removing background...")
        session = new_session("u2netp") # Use lightweight model
        img = Image.open(src_path)
        img_no_bg = remove(img, session=session)
        
        # 2. Split into 2x2 grid
        w, h = img_no_bg.size
        half_w, half_h = w // 2, h // 2
        
        # Define crops (Left-Right, Top-Bottom)
        # 1: Top-Left (Palm)
        # 2: Top-Right (Staff)
        # 3: Bottom-Left (Mudra)
        # 4: Bottom-Right (Levitate)
        crops = [
            (0, 0, half_w, half_h),          # Skill 1
            (half_w, 0, w, half_h),          # Skill 2
            (0, half_h, half_w, h),          # Skill 3
            (half_w, half_h, w, h)           # Skill 4
        ]
        
        filenames = [
            "mage_cast_1.png",
            "mage_cast_2.png",
            "mage_cast_3.png",
            "mage_cast_4.png"
        ]
        
        for i, crop_box in enumerate(crops):
            sprite = img_no_bg.crop(crop_box)
            
            # Trim transparency
            bbox = sprite.getbbox()
            if bbox:
                sprite = sprite.crop(bbox)
            
            save_path = os.path.join(output_dir, filenames[i])
            sprite.save(save_path)
            print(f"Saved skill {i+1} sprite: {save_path}")
            
    except Exception as e:
        print(f"Processing failed: {e}")

if __name__ == "__main__":
    process_cast_sprites()
