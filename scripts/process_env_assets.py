
import cv2
import numpy as np
import os

def process_sheet(input_path, output_dir):
    # Read image
    img = cv2.imread(input_path)
    if img is None:
        print(f"Error: Could not read {input_path}")
        return

    # 1. Chroma Key: Convert Black (#000000) to Transparent
    # Convert to BGRA
    bgra = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
    
    # Define black range (allow small tolerance for compression artifacts)
    lower_black = np.array([0, 0, 0, 0])
    upper_black = np.array([30, 30, 30, 255])
    
    # Create mask
    mask = cv2.inRange(bgra, lower_black, upper_black)
    
    # Set alpha channel to 0 where mask is true (black pixels)
    bgra[mask > 0] = [0, 0, 0, 0]

    # Save the full transparent sheet first
    base_name = os.path.basename(input_path).replace('.png', '_transparent.png')
    full_out_path = os.path.join(output_dir, base_name)
    cv2.imwrite(full_out_path, bgra)
    print(f"Saved full transparent sheet to {full_out_path}")

    # 2. Smart Slicing (Optional - for now we just save the full sheet with alpha)
    # The game engine might use atlas, so having a clean transparency is step 1.
    # Future enhancement: auto-slice into individual files.

if __name__ == "__main__":
    # Input: The absolute path to the generated artifact
    ARTIFACT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\1ef81bdd-bef7-494e-a92c-03154316d506"
    INPUT_FILE = os.path.join(ARTIFACT_DIR, "master_decals_sheet_1769461716879.png")
    
    # Output: Project assets directory
    OUTPUT_DIR = r"e:\6e\ide开发版本\public\assets\environment\decals"
    
    process_sheet(INPUT_FILE, OUTPUT_DIR)
