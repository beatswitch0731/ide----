
import os
from PIL import Image, ImageOps

def process_images():
    source_dir = r"E:\6e\ide开发版本\public\assets\玄士建模\玄士右走"
    output_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_side_strip.png"
    
    # User specified order: 4 -> 3 -> 2 -> 1
    file_order = ["4.png", "3.png", "2.png", "1.png"]
    
    frames = []
    target_size = (512, 512) # Standardize size usually works best
    
    print("Processing images in order: 4 -> 3 -> 2 -> 1")
    
    for fname in file_order:
        path = os.path.join(source_dir, fname)
        if not os.path.exists(path):
            print(f"Error: File not found {path}")
            continue
            
        img = Image.open(path).convert("RGBA")
        
        # 1. Matting / Background Removal (Simple Heuristic for White/Black background)
        # If the image already has transparency, this keeps it.
        # If it has a solid background, we try to make it transparent.
        # For game sprites, usually we check corners.
        
        # Get data
        datas = img.getdata()
        new_data = []
        
        # Check corner pixel to guess background color
        bg_color = img.getpixel((0, 0))
        is_transparent_already = bg_color[3] == 0
        
        if not is_transparent_already:
            print(f"Auto-removing background for {fname} (Color: {bg_color})...")
            # Tolerance for background removal
            tol = 10
            r_bg, g_bg, b_bg, _ = bg_color
            
            for item in datas:
                # If pixel is close to background color, make it transparent
                if abs(item[0] - r_bg) < tol and abs(item[1] - g_bg) < tol and abs(item[2] - b_bg) < tol:
                    new_data.append((255, 255, 255, 0))
                else:
                    new_data.append(item)
            img.putdata(new_data)
            
        # 2. Crop visible bounding box (Trim whitespace)
        bbox = img.getbbox()
        if bbox:
            img = img.crop(bbox)
            
        # 3. Resize/Fit to Target Size (maintaining aspect ratio, centered)
        # Create a new blank canvas
        final_frame = Image.new("RGBA", target_size, (0, 0, 0, 0))
        
        # Scale image to fit within target_size (e.g. max height 400?)
        # Let's say we want character to be ~80% height of the box
        # But we need consistent scale across frames.
        # We should calculate the scale based on the largest frame?
        # For simplicity, we just center the cropped image on the 512x512 canvas.
        # But if frames vary wildly in crop size, the character might jump.
        # BETTER STRATEGY: Don't resize individual frames differently. Resize them all by same factor if needed.
        # Assuming source images are roughly same scale.
        
        # Just paste centered
        w, h = img.size
        # Limit max dimension to 512
        if w > target_size[0] or h > target_size[1]:
            ratio = min(target_size[0]/w, target_size[1]/h)
            new_w = int(w * ratio)
            new_h = int(h * ratio)
            img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
            w, h = new_w, new_h
            
        offset_x = (target_size[0] - w) // 2
        offset_y = (target_size[1] - h) // 2
        # Align bottom? Characters walk on ground. Aligning center-y might make feet jump.
        # Align BOTTOM usually safer for walking.
        offset_y = target_size[1] - h - 20 # 20px padding from bottom
        
        final_frame.paste(img, (offset_x, offset_y))
        
        frames.append(final_frame)

    # 4. Stitch Horizontal Strip
    strip_width = target_size[0] * len(frames)
    strip_height = target_size[1]
    
    strip_img = Image.new("RGBA", (strip_width, strip_height), (0, 0, 0, 0))
    
    for i, frame in enumerate(frames):
        strip_img.paste(frame, (i * target_size[0], 0))
        
    # Save
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    strip_img.save(output_path)
    print(f"Successfully created strip at: {output_path}")
    print(f"Total size: {strip_width}x{strip_height}")

if __name__ == "__main__":
    try:
        process_images()
    except Exception as e:
        print(f"Failed: {e}")
