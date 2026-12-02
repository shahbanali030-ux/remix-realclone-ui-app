import subprocess
import os

workdir = "/tmp/rocket_craft"
os.makedirs(workdir, exist_ok=True)

# 1. Extract the pristine right-side GO orb & timer (x: 740 to 1020, w=280)
subprocess.run([
    "convert", "public/assets/room_rocket/all_rooms_rocket_banner.webp",
    "-crop", "280x280+740+0",
    f"{workdir}/right_orb.png"
], check=True)

# 2. Extract central pure cosmic starfield (x: 320 to 720, w=400, y: 35 to 245, h=210)
subprocess.run([
    "convert", "public/assets/room_rocket/all_rooms_rocket_banner.webp",
    "-crop", "400x210+320+35",
    f"{workdir}/nebula_core.png"
], check=True)

# 3. Create a seamless 1020x210 cosmic nebula strip by resizing and mirroring the nebula core
subprocess.run([
    "convert", f"{workdir}/nebula_core.png",
    "-resize", "820x210!",
    f"{workdir}/nebula_full.png"
], check=True)

# 4. Extract top laser wing blade (x: 200 to 760, w=560, h=45)
subprocess.run([
    "convert", "public/assets/room_rocket/all_rooms_rocket_banner.webp",
    "-crop", "560x45+200+0",
    f"{workdir}/top_blade.png"
], check=True)

# 5. Extract bottom laser wing blade (x: 200 to 760, w=560, h=45)
subprocess.run([
    "convert", "public/assets/room_rocket/all_rooms_rocket_banner.webp",
    "-crop", "560x45+200+235",
    f"{workdir}/bottom_blade.png"
], check=True)

# Stretch top and bottom blades to cover from x=10 to x=830 (w=820)
subprocess.run([
    "convert", f"{workdir}/top_blade.png",
    "-resize", "820x45!",
    f"{workdir}/top_blade_full.png"
], check=True)
subprocess.run([
    "convert", f"{workdir}/bottom_blade.png",
    "-resize", "820x45!",
    f"{workdir}/bottom_blade_full.png"
], check=True)

# Assemble master clean banner frame (1020x280 with transparent background)
subprocess.run([
    "convert", "-size", "1020x280", "xc:transparent",
    # Add nebula background
    f"{workdir}/nebula_full.png", "-geometry", "+0+35", "-composite",
    # Add top blade
    f"{workdir}/top_blade_full.png", "-geometry", "+0+0", "-composite",
    # Add bottom blade
    f"{workdir}/bottom_blade_full.png", "-geometry", "+0+235", "-composite",
    # Add right orb (GO + timer sphere)
    f"{workdir}/right_orb.png", "-geometry", "+740+0", "-composite",
    f"{workdir}/clean_base_blue.png"
], check=True)

# Now generate all 5 level frames with vivid, authentic cosmic coloration:
# Lv.1: Emerald Jade Green
subprocess.run([
    "convert", f"{workdir}/clean_base_blue.png",
    "-modulate", "102,125,72",
    "public/assets/room_rocket/rocket_banner_frame_1.webp"
], check=True)

# Lv.2: Ice Sapphire Blue
subprocess.run([
    "convert", f"{workdir}/clean_base_blue.png",
    "-quality", "95",
    "public/assets/room_rocket/rocket_banner_frame_2.webp"
], check=True)

# Lv.3: Mystic Amethyst Purple
subprocess.run([
    "convert", f"{workdir}/clean_base_blue.png",
    "-modulate", "100,135,145",
    "public/assets/room_rocket/rocket_banner_frame_3.webp"
], check=True)

# Lv.4: Blazing Crimson Red
subprocess.run([
    "convert", f"{workdir}/clean_base_blue.png",
    "-modulate", "100,145,185",
    "public/assets/room_rocket/rocket_banner_frame_4.webp"
], check=True)

# Lv.5: Radiant 24K Imperial Gold (Rich Warm Gold Palette)
subprocess.run([
    "convert", f"{workdir}/clean_base_blue.png",
    "-modulate", "105,150,30",
    "public/assets/room_rocket/rocket_banner_frame_5.webp"
], check=True)

# Also update all_rooms_rocket_banner.webp to point to the pristine clean blue base as universal fallback
subprocess.run([
    "convert", f"{workdir}/clean_base_blue.png",
    "-quality", "95",
    "public/assets/room_rocket/all_rooms_rocket_banner.webp"
], check=True)

print("All 5 pristine rocket banner frames generated successfully!")
