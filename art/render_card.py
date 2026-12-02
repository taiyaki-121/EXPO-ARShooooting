# Usage: python render_card.py <id> [<id> ...] | all
#   renders card.html?id=<id> to ../public/teachers/<id>-card.png (2x, cropped to the card)
import subprocess, sys, os, re
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
ids = sys.argv[1:]
if ids == ["all"]:
    ids = re.findall(r'^  "(\w+)": \{', open(os.path.join(here, "teachers.js"), encoding="utf-8").read(), re.M)
for n in ids:
    tmp = os.path.join(here, f"_{n}.png")
    url = "file:///" + os.path.join(here, "card.html").replace("\\", "/") + f"?id={n}"
    subprocess.run([r"C:\Program Files\Google\Chrome\Application\chrome.exe", "--headless=new", "--disable-gpu",
        "--hide-scrollbars", "--default-background-color=00000000", "--allow-file-access-from-files", "--force-device-scale-factor=2",
        "--window-size=500,960", "--virtual-time-budget=3000", f"--screenshot={tmp}", url], capture_output=True)
    im = Image.open(tmp).convert("RGBA"); a = np.asarray(im)
    ys, xs = np.where(a[..., 3] > 8)
    box = (max(0, xs.min() - 2), max(0, ys.min() - 2), min(im.width, xs.max() + 2), min(im.height, ys.max() + 2))
    im.crop(box).save(os.path.join(here, "..", "public", "teachers", f"{n}-card.png"))
    os.remove(tmp); print(n, box)
