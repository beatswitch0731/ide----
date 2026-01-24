from PIL import Image
import os
import math
import glob

def remove_background_and_save(src_path, dest_path, tolerance=30):
    try:
        print(f"Processing {src_path} -> {dest_path}...")
        img = Image.open(src_path).convert("RGBA")
        datas = img.getdata()
        
        # Sample corners
        bg_color = datas[0] 
        print(f"  Ref Color: {bg_color}")
        
        newData = []
        for item in datas:
            dist = math.sqrt(sum([(a - b) ** 2 for a, b in zip(item[:3], bg_color[:3])]))
            if dist < tolerance:
                newData.append((0, 0, 0, 0)) # Fully Transparent
            else:
                newData.append(item)
        
        img.putdata(newData)
        # Ensure dir exists
        os.makedirs(os.path.dirname(dest_path), exist_ok=True)
        img.save(dest_path, "PNG")
        print(f"  Success!")
    except Exception as e:
        print(f"  Error: {e}")

artifact_dir = r"C:\Users\rust1\.gemini\antigravity\brain\196c58fe-cebd-4755-aa2e-178ba210f008"
target_dir = r"e:\6e\ide开发版本\public\assets\vfx"

# Map partial name to target filename
tasks = [
    ("s1_impact_sheet", "s1_impact_sheet.png"),
    ("s1_gathering", "s1_gathering.png"),
    ("void_kanji", "void_kanji.png")
]

for partial, target_name in tasks:
    # Find latest file
    pattern = os.path.join(artifact_dir, f"{partial}_*.png")
    files = glob.glob(pattern)
    if not files:
        print(f"No file found for {partial}")
        continue
    
    # Sort by time, take latest
    latest_file = max(files, key=os.path.getctime)
    dest_path = os.path.join(target_dir, target_name)
    
    remove_background_and_save(latest_file, dest_path, tolerance=50)
