
import os
from PIL import Image

def analyze_projection(brightness_data, length, threshold=10):
    """
    Analyzes a 1D array of brightness values to find segmentation gaps.
    Returns a list of (start, end) tuples for each segment.
    """
    segments = []
    in_segment = False
    start = 0
    
    # Simple state machine to find blocks of non-black pixels
    for i in range(length):
        val = brightness_data[i]
        if val > threshold:
            if not in_segment:
                start = i
                in_segment = True
        else:
            if in_segment:
                # Segment ended
                # Ignore tiny noise segments (< 10px)
                if i - start > 10:
                    segments.append((start, i))
                in_segment = False
                
    if in_segment:
        segments.append((start, length))
        
    return segments

def smart_pack_vfx():
    # 1. Load Source Image
    # Use the raw generate result or the processed one. 
    # Use 'magic_circle.png' current version (which might be resized). 
    # Better to verify its dimensions.
    src_path = r"E:\6e\ide开发版本\public\assets\vfx\magic_circle.png"
    
    if not os.path.exists(src_path):
        print("Error: Source file not found")
        return

    print(f"Loading {src_path}...")
    img = Image.open(src_path).convert("RGBA")
    width, height = img.size
    print(f"Source Dimensions: {width}x{height}")
    
    # 2. Analyze Grid via Projection (Find Rows and Cols)
    # Convert to grayscale for analysis
    gray = img.convert("L")
    pixels = gray.load()
    
    # Calculate Row Sums (Y-axis projection)
    row_sums = [0] * height
    for y in range(height):
        row_sum = 0
        for x in range(0, width, 5): # Sample every 5th pixel for speed
            if pixels[x, y] > 20: row_sum += 1
        row_sums[y] = row_sum

    # Calculate Col Sums (X-axis projection)
    col_sums = [0] * width
    for x in range(width):
        col_sum = 0
        for y in range(0, height, 5):
            if pixels[x, y] > 20: col_sum += 1
        col_sums[x] = col_sum
        
    # Detect Rows and Cols
    rows = analyze_projection(row_sums, height)
    cols = analyze_projection(col_sums, width)
    
    print(f"Detected {len(rows)} Rows and {len(cols)} Cols")
    
    if len(rows) != 6 or len(cols) != 5:
        print("Warning: Grid detection mismatch! Expected 5x6.")
        print(f"Rows: {rows}")
        print(f"Cols: {cols}")
        # Fallback to simple math division if detection fails?
        # A failed detection usually means artifacts or contiguous glow.
        # We will try to proceed with what we found or fallback.
        if len(rows) == 0 or len(cols) == 0:
            print("Detection failed completely. Aborting smart pack.")
            return

    # 3. Extract Sprites & Measure Max Radius
    sprites = []
    max_w = 0
    max_h = 0
    
    # Iterate through the grid
    for r_idx, (r_start, r_end) in enumerate(rows):
        for c_idx, (c_start, c_end) in enumerate(cols):
            # Crop the cell
            cell = img.crop((c_start, r_start, c_end, r_end))
            
            # Find Content BBox (Trim black space)
            bbox = cell.getbbox()
            if bbox:
                sprite = cell.crop(bbox)
                sprites.append(sprite)
                
                if sprite.width > max_w: max_w = sprite.width
                if sprite.height > max_h: max_h = sprite.height
            else:
                # Empty cell?
                sprites.append(None)
                
    print(f"Max Content Size: {max_w}x{max_h}")
    
    # 4. Standardize Target Size
    # Add a little padding
    target_size = max(max_w, max_h) + 10
    # Round up to nearest even number or power of 2 (e.g. 256)
    if target_size < 256: target_size = 256
    else: target_size = (target_size // 32 + 1) * 32
    
    print(f"Standardized Frame Size: {target_size}x{target_size}")
    
    # 5. Create New Strip
    # 5 cols, 6 rows
    final_w = target_size * 5
    final_h = target_size * 6
    
    new_sheet = Image.new("RGBA", (final_w, final_h), (0, 0, 0, 0))
    
    idx = 0
    # We follow the detected grid order (Row-major)
    for r in range(len(rows)):
        for c in range(len(cols)):
            if idx < len(sprites):
                spr = sprites[idx]
                idx += 1
                
                if spr:
                    # Paste CENTERED
                    dest_x = (c * target_size) + (target_size - spr.width) // 2
                    dest_y = (r * target_size) + (target_size - spr.height) // 2
                    
                    new_sheet.paste(spr, (dest_x, dest_y))
                    
    # 6. Save
    out_path = r"E:\6e\ide开发版本\public\assets\vfx\magic_circle_aligned.png"
    new_sheet.save(out_path)
    print(f"Success! Saved aligned sheet to {out_path}")
    print("Please use this new path in your renderer.")

if __name__ == "__main__":
    smart_pack_vfx()
