# Usage: python contact_sheet.py <out.png> [scene]  -- all 8 cards side by side (scene = picture area only)
import sys
from PIL import Image

ids = ["suzuki", "osawa", "yagi", "ohashi", "shibata", "futamura", "kano", "kato"]
scene = len(sys.argv) > 2 and sys.argv[2] == "scene"
ims = [Image.open(f"../public/teachers/{n}-card.png") for n in ids]
if scene:
    ims = [i.crop((60, 180, 907, 830)) for i in ims]
W = min(i.width for i in ims)
ims = [i.resize((W, int(i.height * W / i.width))) for i in ims]
H = max(i.height for i in ims)
out = Image.new("RGB", (W * 4, H * 2))
for k, im in enumerate(ims):
    out.paste(im, ((k % 4) * W, (k // 4) * H))
s = 0.4 if scene else 0.35
out.resize((int(W * 4 * s), int(H * 2 * s))).save(sys.argv[1])
