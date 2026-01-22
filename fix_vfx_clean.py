import os
from PIL import Image, ImageDraw, ImageChops

def clean_circle_vfx(image_path, fade_start=0.9):
    print(f"Processing {image_path}...")
    try:
        img = Image.open(image_path).convert("RGBA")
        width, height = img.size
        
        # 1. Create a Hard Radial Mask
        # Anything outside the circle will be FORCED to (0,0,0,0)
        cx, cy = width / 2, height / 2
        radius = min(cx, cy)
        
        mask = Image.new("L", (width, height), 0)
        draw = ImageDraw.Draw(mask)
        
        # Draw the main visible area (Fade start to 1.0 is the soft edge)
        # We start fading at 'fade_start' (e.g., 90% radius)
        # But crucially, we STOP drawing at 100% radius. The background stays BLACK (0).
        
        # Draw gradient manually for control
        for r in range(int(radius), 0, -1):
            norm_dist = r / radius
            
            if norm_dist < fade_start:
                alpha = 255
            else:
                # Linear fade from fade_start to 1.0
                t = (norm_dist - fade_start) / (1.0 - fade_start)
                # t goes 0 -> 1
                alpha = int(255 * (1 - t))
                
            draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=alpha)
            
        # 2. Apply Mask to Alpha Channel
        r, g, b, a = img.split()
        new_a = ImageChops.multiply(a, mask)
        
        # 3. Apply Mask to RGB Channels (Premultiply/Clean)
        # This is CRITICAL for 'Screen' blend mode.
        # If we have (50, 50, 50, 0), Screen mode might still pick up the 50 if ignored alpha.
        # We want (0, 0, 0, 0) for background.
        
        # Convert mask to Black/White image for mult
        # Actually simplest way: create a black background image, composite current img over it using the mask?
        # No, we want transparent background.
        
        # We multiply R, G, B by the mask as well effectively.
        # This ensures that where alpha is 0, RGB is also 0.
        
        r = ImageChops.multiply(r, mask)
        g = ImageChops.multiply(g, mask)
        b = ImageChops.multiply(b, mask)
        
        final_img = Image.merge("RGBA", (r, g, b, new_a))
        
        final_img.save(image_path)
        print(f"Cleaned: {image_path}")

    except Exception as e:
        print(f"Error: {e}")

# Process
base_path = r"e:\6e\ide开发版本\public\assets\vfx"
files = ["mage_s3_void_core.png", "mage_s3_void_galaxy.png"]

for f in files:
    full_path = os.path.join(base_path, f)
    if os.path.exists(full_path):
        clean_circle_vfx(full_path, fade_start=0.85) # Start fading at 85% radius
    else:
        print(f"Missing: {full_path}")
