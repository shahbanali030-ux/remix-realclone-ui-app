#!/bin/bash
set -e

mkdir -p /tmp/rocket_work

# Step 1: Create the seamless clean base with feathered edges
convert public/assets/room_rocket/all_rooms_rocket_banner.webp \
  \( public/assets/room_rocket/all_rooms_rocket_banner.webp -crop 300x280+340+0 -blur 0x1.5 \) \
  -geometry +0+0 -composite \
  /tmp/rocket_work/clean_base_blue.png

# Step 2: Create color-graded bases for each of the 5 levels
# Lv.1: Emerald Green (hue ~ 135deg, tint with emerald cyan)
convert /tmp/rocket_work/clean_base_blue.png \
  -modulate 100,120,70 \
  /tmp/rocket_work/base_lv1.png

# Lv.2: Ice Sapphire Blue (original pristine cosmic cyan/blue)
cp /tmp/rocket_work/clean_base_blue.png /tmp/rocket_work/base_lv2.png

# Lv.3: Mystic Amethyst Purple
convert /tmp/rocket_work/clean_base_blue.png \
  -modulate 100,130,145 \
  /tmp/rocket_work/base_lv3.png

# Lv.4: Blazing Crimson Red
convert /tmp/rocket_work/clean_base_blue.png \
  -modulate 100,140,185 \
  /tmp/rocket_work/base_lv4.png

# Lv.5: Radiant 24K Imperial Gold
convert /tmp/rocket_work/clean_base_blue.png \
  -modulate 105,145,45 \
  /tmp/rocket_work/base_lv5.png

# Function to composite a level banner with its distinct Behance rocket model on the left
build_level_banner() {
  local lv=$1
  local base_img="/tmp/rocket_work/base_lv${lv}.png"
  local rocket_img="public/assets/room_rocket/rocket_stage_${lv}.webp"
  local out_img="public/assets/room_rocket/rocket_banner_v3_${lv}.webp"

  # Rotate rocket by -38 degrees so nose points diagonally forward/up
  convert "$rocket_img" -background transparent -rotate -38 /tmp/rocket_work/rot_rocket_${lv}.png
  
  # Scale rocket to fit the left wing frame (~180x180 to 210x210 depending on level)
  local rocket_w=200
  if [ "$lv" -eq 5 ]; then
    rocket_w=230
  elif [ "$lv" -eq 1 ]; then
    rocket_w=185
  fi
  convert /tmp/rocket_work/rot_rocket_${lv}.png -resize "${rocket_w}x${rocket_w}" /tmp/rocket_work/scaled_rocket_${lv}.png

  # Create a glowing porthole ring for the DP at cx=115, cy=112, radius=32
  convert "$base_img" \
    /tmp/rocket_work/scaled_rocket_${lv}.png -geometry +5+35 -composite \
    \( -size 1020x280 xc:transparent -fill transparent -stroke "rgba(255,255,255,0.85)" -strokewidth 2.5 -draw "circle 116,114 116,146" \) -composite \
    \( -size 1020x280 xc:transparent -fill transparent -stroke "rgba(250,204,21,0.95)" -strokewidth 1.5 -draw "circle 116,114 116,144" \) -composite \
    "$out_img"
}

build_level_banner 1
build_level_banner 2
build_level_banner 3
build_level_banner 4
build_level_banner 5

echo "All 5 level banners built successfully!"
