import os
import math
from PIL import Image, ImageDraw

def apply_radial_mask(image_path):
    print(f"Processing {image_path}...")
    try:
        img = Image.open(image_path).convert("RGBA")
        width, height = img.size
        
        # Create a radial gradient mask
        # Center is white (255), edges are black (0)
        mask = Image.new("L", (width, height), 0)
        draw = ImageDraw.Draw(mask)
        
        # Calculate radius
        cx, cy = width / 2, height / 2
        max_radius = min(cx, cy)
        
        # Draw gradient
        # We can simulate a gradient by drawing concentric circles
        for r in range(int(max_radius), 0, -1):
            # Calculate alpha based on distance from center
            # Let's make it fade out starting from 70% radius to 100% radius
            norm_dist = r / max_radius
            
            if norm_dist < 0.7:
                alpha = 255
            else:
                # Fade from 0.7 to 1.0
                t = (norm_dist - 0.7) / 0.3 # 0 to 1
                alpha = int(255 * (1 - t))
            
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=alpha)
            
        # Composite the mask into the image's alpha channel
        # We multiply the existing alpha by the new mask
        r, g, b, a = img.split()
        
        # Create a new alpha channel by multiplying existing 'a' with 'mask'
        # Formula: new_a = (a * mask) / 255
        # There isn't a direct "multiply" channel op in basic PIL easily without numpy usually, 
        # but ImageChops.multiply works on images.
        from PIL import ImageChops
        new_a = ImageChops.multiply(a, mask)
        
        # Merge back
        final_img = Image.merge("RGBA", (r, g, b, new_a))
        
        # Save overwrite
        final_img.save(image_path)
        print(f"Success: {image_path}")
        
    except Exception as e:
        print(f"Error processing {image_path}: {e}")

# Process the files
base_path = r"e:\6e\ide开发版本\public\assets\vfx"
files = [
    "mage_s3_void_galaxy.png",
    "mage_s3_void_core.png"
]

for f in files:
    full_path = os.path.join(base_path, f)
    if os.path.exists(full_path):
        apply_radial_mask(full_path)
    else:
        print(f"File not found: {full_path}")
