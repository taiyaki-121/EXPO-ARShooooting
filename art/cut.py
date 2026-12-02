# Usage: python cut.py <photo.png> <out.png> [max_saturation=30] [min_brightness=95] [min_warmth=-999]  -- removes a plain gray background
import sys, numpy as np
from collections import deque
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert('RGB'); a = np.array(im).astype(int); h, w, _ = a.shape
lum = a.mean(2); sat = a.max(2) - a.min(2)
SAT = int(sys.argv[3]) if len(sys.argv) > 3 else 30
LUM = int(sys.argv[4]) if len(sys.argv) > 4 else 95
WARM = int(sys.argv[5]) if len(sys.argv) > 5 else -999
cand = (sat < SAT) & (lum > LUM) & (lum < 230) & ((a[...,0] - a[...,2]) >= WARM)
def flood(mask, seeds):
    out = np.zeros((h, w), bool); q = deque(s for s in seeds if mask[s])
    while q:
        y, x = q.popleft()
        if out[y, x]: continue
        out[y, x] = True
        for ny, nx in ((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not out[ny, nx]: q.append((ny, nx))
    return out
seeds = [(0, x) for x in range(w)] + [(y, x) for y in range(int(h*0.75)) for x in (0,1,2,w-1,w-2,w-3)]
bg = flood(cand, seeds)
fg = ~bg; fg[:, :4] = False; fg[:, -2:] = False
# keep the largest piece
lab = np.zeros((h, w), int); best = (0, 0); n = 0
for sy in range(h):
    for sx in range(w):
        if fg[sy, sx] and not lab[sy, sx]:
            n += 1; comp = flood(fg & (lab == 0), [(sy, sx)]); lab[comp] = n
            if comp.sum() > best[0]: best = (comp.sum(), n)
alpha = np.where(lab == best[1], 255.0, 0.0)
for i in range(50): alpha[h-50+i] *= 1 - i/50
A = Image.fromarray(alpha.astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
out = im.convert('RGBA'); out.putalpha(A); out = out.crop(out.getbbox()); out.save(sys.argv[2]); print(out.size)
