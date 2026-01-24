import zipfile
import os
import shutil

zip_path = "restored_assets.zip"
target_dir = r"e:\6e\ide开发版本\public\assets\vfx"
os.makedirs(target_dir, exist_ok=True)

# Mappings: Key keyword -> Target filename
targets = {
    "s1_impact": "s1_impact_sheet.png",
    "void_kanji": "void_kanji.png",
    "起手": "s1_gathering.png" 
}

try:
    with zipfile.ZipFile(zip_path, 'r') as z:
        for info in z.infolist():
            # Try to decode filename if needed, usually it's utf-8 or cp437
            try:
                fname = info.filename.encode('cp437').decode('utf-8')
            except:
                fname = info.filename
            
            # Check matches
            for key, dest_name in targets.items():
                if key in fname:
                    print(f"Found match: {fname} -> {dest_name}")
                    
                    # Extract to temp
                    extracted = z.extract(info, path="temp_extract")
                    
                    # Move to target
                    dest_path = os.path.join(target_dir, dest_name)
                    shutil.move(extracted, dest_path)
                    print(f"  Restored to {dest_path}")

    # Cleanup
    if os.path.exists("temp_extract"):
        shutil.rmtree("temp_extract")
    print("Extraction complete.")

except Exception as e:
    print(f"Error: {e}")
