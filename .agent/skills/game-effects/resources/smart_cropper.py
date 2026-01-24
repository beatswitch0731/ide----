from PIL import Image
import sys
import numpy as np

def process_sprite_sheet(input_path, output_path, threshold=20):
    """
    Smart Chroma Key for VFX Sprite Sheets.
    Converts Black (#000000) to Transparent.
    Preserves luminosity for additive blending.
    """
    img = Image.open(input_path).convert("RGBA")
    data = np.array(img)

    # Calculate Luma (Y = 0.299R + 0.587G + 0.114B)
    r, g, b, a = data.T
    luma = 0.299 * r + 0.587 * g + 0.114 * b

    # Create Alpha Mask based on Luma
    # If pixel is very dark, it becomes transparent.
    # Lighter pixels become opaque.
    
    # Hard Cutoff for "Pure Black" background
    mask = (luma > threshold).astype(np.uint8) * 255
    
    # Optional: Soft falloff for smoke/glow
    # alpha = np.clip(luma * 2, 0, 255)
    
    data[..., 3] = mask.T
    
    result = Image.fromarray(data)
    result.save(output_path)
    print(f"Processed {input_path} -> {output_path}")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python smart_cropper.py <input> <output>")
    else:
        process_sprite_sheet(sys.argv[1], sys.argv[2])
