# Usage: python fade_sides.py <sprite.png> [px=30]  -- fades straight left/right edges of a cut-out
import sys, numpy as np
from PIL import Image
p = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 30
im = Image.open(p).convert("RGBA"); a = np.array(im).astype(float); w = a.shape[1]
ramp = np.linspace(0, 1, n) ** 1.5
a[:, :n, 3] *= ramp; a[:, w-n:, 3] *= ramp[::-1]
Image.fromarray(a.astype("uint8")).save(p); print("faded", p)
