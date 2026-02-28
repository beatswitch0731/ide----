from PIL import Image
import random
import os

ASSET_DIR = r"e:\6e\ide开发版本\public\assets\environment"
OUTPUT_PATH = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e\grass_style_preview.png"

def create_mockup():
    # 1. Load Background
    bg_path = os.path.join(ASSET_DIR, "grass_texture_hd.png")
    if not os.path.exists(bg_path):
        print("Background not found")
        return
        
    bg = Image.open(bg_path).convert("RGBA")
    # Resize to be closer to game scale perspective if needed, but for texture review 1:1 is best.
    # Tile it 2x2 to show seamlessness
    w, h = bg.size
    mockup_w, mockup_h = w * 2, h * 2
    mockup = Image.new("RGBA", (mockup_w, mockup_h))
    
    mockup.paste(bg, (0, 0))
    mockup.paste(bg, (w, 0))
    mockup.paste(bg, (0, h))
    mockup.paste(bg, (w, h))

    # 2. Load Tufts
    tufts_path = os.path.join(ASSET_DIR, "grass_tufts.png")
    if os.path.exists(tufts_path):
        tufts = Image.open(tufts_path).convert("RGBA")
        
        # Naive attempt to grab some crops (assuming it's a sheet)
        # We'll just take a few random crops from the center area
        # Assuming the sheet is roughly 1024x1024
        t_w, t_h = tufts.size
        
        for i in range(10):
            # Random crop
            cw, ch = 100, 100
            x = random.randint(0, t_w - cw)
            y = random.randint(0, t_h - ch)
            crop = tufts.crop((x, y, x+cw, y+ch))
            
            # Place randomly on mockup
            dest_x = random.randint(0, mockup_w - cw)
            dest_y = random.randint(0, mockup_h - ch)
            
            # Simple alpha composition
            mockup.alpha_composite(crop, (dest_x, dest_y))

    # Save
    mockup.save(OUTPUT_PATH)
    print(f"Preview saved to {OUTPUT_PATH}")

if __name__ == "__main__":
    create_mockup()
