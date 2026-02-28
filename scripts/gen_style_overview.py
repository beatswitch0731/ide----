from PIL import Image
import os
import glob

ARTIFACT_DIR = r"C:\Users\rust1\.gemini\antigravity\brain\c28ba10c-d0a4-4d09-b8f0-897bdcad805e"
OUTPUT_PATH = os.path.join(ARTIFACT_DIR, "style_comparison.png")

STYLES = {
    "Ink Wash": "style_ink_wash",
    "Retro Pixel": "style_retro_pixel",
    "Impasto": "style_impasto",
    "Minimalist": "style_minimalist"
}

def create_overview():
    # Find images
    images = []
    labels = []
    
    for label, prefix in STYLES.items():
        files = glob.glob(os.path.join(ARTIFACT_DIR, f"{prefix}_*.png"))
        if files:
            latest = max(files, key=os.path.getctime)
            img = Image.open(latest).resize((400, 400)) # Normalize size
            images.append(img)
            labels.append(label)
        else:
            print(f"Missing {label}")
            images.append(Image.new('RGB', (400, 400), (200, 200, 200))) # Gray placeholder

    if not images:
        return

    # Create 2x2 grid
    grid_size = 800
    overview = Image.new('RGB', (grid_size, grid_size))
    
    overview.paste(images[0], (0, 0))
    overview.paste(images[1], (400, 0))
    overview.paste(images[2], (0, 400))
    overview.paste(images[3], (400, 400))
    
    overview.save(OUTPUT_PATH)
    print(f"Comparison saved to {OUTPUT_PATH}")

if __name__ == "__main__":
    create_overview()
