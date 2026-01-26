
import os
from PIL import Image

def process_vfx():
    src_path = r"C:/Users/rust1/.gemini/antigravity/brain/c0ffbafb-6162-4136-839e-6da93a9fbf75/magic_circle_vfx_1769445334766.png"
    out_path = r"E:\6e\ide开发版本\public\assets\vfx\magic_circle.png"
    
    if not os.path.exists(src_path):
        print("Source file not found")
        return

    print(f"Processing {src_path}...")
    img = Image.open(src_path).convert("RGBA")
    
    # Simple Black Removal
    pixels = img.load()
    w, h = img.size
    
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            # If Black (low brightness), remove
            if r < 30 and g < 30 and b < 30:
                pixels[x, y] = (0, 0, 0, 0)
            else:
                # Optional: Add Glow? (Lighter blend mode handles this usually)
                pass
                
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    img.save(out_path)
    print(f"Saved to {out_path}")

if __name__ == "__main__":
    process_vfx()
