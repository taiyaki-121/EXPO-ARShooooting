# Usage: python grabcut.py <photo.png> <out.png>  -- OpenCV GrabCut cut-out for tricky backgrounds
import sys, cv2, numpy as np
from PIL import Image, ImageFilter
img = cv2.imread(sys.argv[1]); h, w = img.shape[:2]
mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
# probable foreground: a head-and-shoulders silhouette
cv2.ellipse(mask, (w//2, int(h*0.33)), (int(w*0.24), int(h*0.26)), 0, 0, 360, cv2.GC_PR_FGD, -1)
cv2.rectangle(mask, (int(w*0.04), int(h*0.55)), (int(w*0.96), h-1), cv2.GC_PR_FGD, -1)
# sure foreground: face centre and chest; sure background: top corners strip
cv2.ellipse(mask, (w//2, int(h*0.36)), (int(w*0.12), int(h*0.14)), 0, 0, 360, cv2.GC_FGD, -1)
cv2.rectangle(mask, (int(w*0.35), int(h*0.65)), (int(w*0.65), h-1), cv2.GC_FGD, -1)
mask[:int(h*0.05), :] = cv2.GC_BGD
mask[:int(h*0.45), :int(w*0.08)] = cv2.GC_BGD
mask[:int(h*0.45), -int(w*0.08):] = cv2.GC_BGD
bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
cv2.grabCut(img, mask, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
fg = np.isin(mask, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(fg)
keep = (lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(float) * 255
for i in range(50): keep[h-50+i] *= 1 - i/50
A = Image.fromarray(keep.astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
out = Image.open(sys.argv[1]).convert('RGBA'); out.putalpha(A); out = out.crop(out.getbbox()); out.save(sys.argv[2]); print(out.size)
