import os
import shutil
from PIL import Image
import glob

ARTIFACT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
TARGET_DIR = r"e:\6e\ide开发版本\public\assets\environment"

def process_texture():
    # Find latest texture
    files = glob.glob(os.path.join(ARTIFACT_DIR, "grass_texture_hd_*.png"))
    if not files:
        print("No texture found")
        return
    latest = max(files, key=os.path.getctime)
    
    img = Image.open(latest)
    # Resize to 512x512 just in case
    img = img.resize((512, 512), Image.Resampling.LANCZOS)
    
    target_path = os.path.join(TARGET_DIR, "grass_texture_hd.png")
    img.save(target_path)
    print(f"Saved texture to {target_path}")

def process_tufts():
    files = glob.glob(os.path.join(ARTIFACT_DIR, "grass_tufts_*.png"))
    if not files:
        print("No tufts found")
        return
    latest = max(files, key=os.path.getctime)
    
    img = Image.open(latest).convert("RGBA")
    datas = img.getdata()
    
    newData = []
    # Simple white removal
    for item in datas:
        if item[0] > 230 and item[1] > 230 and item[2] > 230:
            newData.append((255, 255, 255, 0))
        else:
            newData.append(item)
            
    img.putdata(newData)
    
    target_path = os.path.join(TARGET_DIR, "grass_tufts.png")
    img.save(target_path)
    print(f"Saved tufts to {target_path}")

if __name__ == "__main__":
    process_texture()
    process_tufts()
