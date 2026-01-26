
from PIL import Image
import os

def analyze_reference():
    ref_path = r"E:\6e\ide开发版本\public\assets\玄士建模\processed\walk_front_strip.png"
    img = Image.open(ref_path)
    w, h = img.size
    
    # Assuming Horizontal Strip 4 Frames? No, code says width/4.
    # So if 1024x1024, frame size is 256x1024.
    frame_w = w // 4
    frame_h = h
    
    # Get frame 0 (Idle)
    frame0 = img.crop((0, h//2, frame_w, h)) # Crop Bottom Half (Real Body)
    
    # Get bounding box of content
    bbox = frame0.getbbox()
    if bbox:
        content_w = bbox[2] - bbox[0]
        content_h = bbox[3] - bbox[1]
        print(f"REF_CONTENT_SIZE: {content_w}x{content_h}")
        print(f"REF_FOOT_Y: {bbox[3]}") # Relative to bottom-half top (0-512)
        print(f"REF_HEAD_Y: {bbox[1]}")
    else:
        print("REF_EMPTY")

analyze_reference()
