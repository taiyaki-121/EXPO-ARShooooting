# Writes each teacher's themed scene (`motif`, SVG in a 400x300 box) into teachers.js.
# Keep shapes in the left ground (x<115) and right sky (x>285); the middle is the teacher.
import json, os

here = os.path.dirname(os.path.abspath(__file__))
path = os.path.join(here, "teachers.js")


def dog(x, y, k=1.0):
    return (f'<g transform="translate({x} {y}) scale({k})"><path class="d" d="M0 0 L2 -12 Q1 -19 8 -20 L27 -20 Q30 -27 34 -28 '
            'L36 -34 L39 -28 Q45 -27 46 -21 L42 -19 Q38 -16 37 -12 L38 0 L34 0 L32 -10 L12 -10 L10 0 L6 0 L7 -10 L4 -9 L3 0 Z'
            ' M3 -16 Q-7 -22 -10 -12 Q-4 -17 3 -12 Z"/><circle class="g" cx="40" cy="-24" r="1"/></g>')


def paw(x, y):
    return (f'<g class="g" transform="translate({x} {y})"><ellipse cx="0" cy="0" rx="4.5" ry="3.8"/>'
            '<circle cx="-4.5" cy="-5.5" r="1.8"/><circle cx="-1.6" cy="-8" r="1.8"/>'
            '<circle cx="1.6" cy="-8" r="1.8"/><circle cx="4.5" cy="-5.5" r="1.8"/></g>')


def bolt(x, y, k=1.0):
    return f'<path class="g" transform="translate({x} {y}) scale({k})" d="M0 0 L-8 16 L-1 16 L-6 32 L8 11 L1 11 L6 0 Z"/>'


def heart(x, y, k=1.0):
    return (f'<path class="g" transform="translate({x} {y}) scale({k})" '
            'd="M0 3 C0 -2 -7 -2 -7 3 C-7 7 0 11 0 13 C0 11 7 7 7 3 C7 -2 0 -2 0 3Z"/>')


def coin(x, y):
    return (f'<circle class="g" cx="{x}" cy="{y}" r="7"/>'
            f'<text class="d" x="{x}" y="{y + 3.5}" font-size="9" font-weight="900" text-anchor="middle">¥</text>')


def bean(x, y, r):
    return (f'<g transform="translate({x} {y}) rotate({r})"><ellipse class="g" rx="6" ry="8.5"/>'
            '<path d="M0 -7 Q-3 0 0 7" stroke="#2a1606" stroke-width="1.6" fill="none"/></g>')


def steam(*xs, y=258):
    return "".join(f'<path class="s" opacity=".85" d="M{x} {y} q-7 -11 0 -22 q7 -11 0 -22"/>' for x in xs)


M = {
    "suzuki": dog(14, 292, 1.05) + dog(64, 292, 0.9)
    + "".join(paw(x, y) for x, y in [(300, 236), (318, 212), (304, 188), (326, 166), (312, 142), (334, 118)]),

    "osawa": bolt(322, 100, 1.3) + bolt(356, 168, 0.9)
    + '<text class="g" x="30" y="150" font-size="26" font-weight="900">Z</text>'
    + '<text class="g" x="56" y="122" font-size="19" font-weight="900">z</text>'
    + '<text class="g" x="76" y="100" font-size="14" font-weight="900">z</text>'
    + '<rect class="d" x="24" y="262" width="16" height="30" rx="3"/>'
    + '<rect class="d" x="46" y="268" width="14" height="24" rx="3"/>'
    + '<rect class="d" x="66" y="281" width="26" height="11" rx="3"/>' + bolt(32, 268, 0.45),

    "yagi": '<polyline class="s" points="288,236 302,222 315,229 330,200 344,209 360,176 380,152"/>'
    + '<path class="g" d="M384 148 l-12 1 l7 10z"/>'
    + "".join(f'<rect class="g" x="{x}" y="{y}" width="4" height="{h}" rx="1" opacity=".7"/>' for x, y, h in
              [(296, 236, 14), (310, 226, 16), (324, 214, 18), (338, 206, 18), (352, 190, 22), (366, 170, 26)])
    + coin(36, 150) + coin(66, 176) + coin(46, 206)
    + '<circle class="d" cx="26" cy="282" r="10"/><circle class="d" cx="74" cy="282" r="10"/>'
    + '<path class="d" d="M26 282 L40 264 L62 264 L74 282 L66 282 L58 272 L44 272 L32 282Z '
      'M36 262 L48 256 L60 258 L58 264 L40 266Z M60 262 L66 254 L70 256 L64 264Z"/>'
    + '<circle class="g" cx="26" cy="282" r="3"/><circle class="g" cx="74" cy="282" r="3"/>',

    "ohashi": '<polygon class="beam" points="6,300 30,300 205,18 168,12"/>'
    + '<polygon class="beam" points="394,300 370,300 195,18 232,12"/>'
    + heart(42, 128, 1.3) + heart(76, 100, 0.9) + heart(58, 172, 1.0) + heart(330, 150, 1.1) + heart(358, 200, 0.8)
    + '<path class="d" d="M18 270 H94 Q92 292 56 292 Q20 292 18 270Z"/>'
    + '<rect class="g" x="18" y="268" width="76" height="3" rx="1.5" opacity=".7"/>'
    + '<path class="s" d="M70 262 L104 226 M76 264 L108 232"/>' + steam(40, 54, y=262),

    "shibata": '<path class="d" d="M8 292 L44 238 L80 292 Z"/>'
    + '<path class="g" d="M44 292 L44 260 L56 292Z" opacity=".9"/>'
    + '<path d="M86 292 L108 284 M88 284 L110 292" stroke="#03040c" stroke-width="4"/>'
    + '<path fill="#ffb347" style="filter:drop-shadow(0 0 6px #ff7a1a) drop-shadow(0 0 14px #ff5a00)" '
      'd="M98 288 q-11 -12 -1 -30 q3 11 8 13 q6 9 -7 17Z"/>'
    + '<path class="s" opacity=".6" d="M99 254 q-8 -14 2 -28 q8 -14 -2 -28"/>'
    + '<path class="s" d="M296 96 h-10 v14 M374 96 h10 v14 M296 220 h-10 v-14 M374 220 h10 v-14"/>'
    + '<circle cx="306" cy="118" r="5" fill="#ff4d4d" style="filter:drop-shadow(0 0 5px #ff2a2a)"/>'
    + '<text class="g" x="316" y="123" font-size="13" font-weight="900" letter-spacing="1">REC</text>',

    "futamura": '<path class="s" d="M0 293 H118"/>'
    + '<rect class="d" x="10" y="266" width="30" height="22" rx="3"/><rect class="d" x="30" y="256" width="13" height="12"/>'
    + '<rect class="d" x="14" y="258" width="6" height="10"/><rect class="d" x="46" y="272" width="28" height="16" rx="2"/>'
    + '<rect class="d" x="78" y="272" width="28" height="16" rx="2"/>'
    + "".join(f'<rect class="g" x="{x}" y="276" width="6" height="5" rx="1"/>' for x in (50, 62, 82, 94))
    + "".join(f'<circle class="g" cx="{x}" cy="290" r="2.6"/>' for x in (16, 34, 52, 68, 84, 100))
    + '<path class="s" d="M282 262 Q330 204 392 150"/><path class="s" d="M300 272 Q348 214 404 162"/>'
    + "".join(f'<path class="s" opacity=".7" d="M{a} {b} L{c} {d}"/>' for a, b, c, d in
              [(292, 250, 306, 260), (308, 230, 322, 241), (326, 212, 340, 223), (346, 194, 360, 205), (366, 178, 380, 189)]),

    "kano": '<polygon class="beam" points="80,276 170,256 170,296"/>'
    + '<path class="d" d="M8 288 L10 276 Q14 270 24 268 L34 259 H58 L68 268 Q78 270 80 276 L80 288 Z"/>'
    + '<path class="g" opacity=".55" d="M37 261 H55 L62 268 H31Z"/>'
    + '<circle class="d" cx="24" cy="289" r="6.5"/><circle class="d" cx="64" cy="289" r="6.5"/>'
    + '<circle class="g" cx="24" cy="289" r="2"/><circle class="g" cx="64" cy="289" r="2"/>'
    + '<circle class="g" cx="79" cy="277" r="2.2"/>'
    + '<polyline class="s" opacity=".75" points="300,148 322,124 346,132 362,108"/>'
    + '<polyline class="s" opacity=".75" points="346,132 372,150 352,176 322,172 300,148"/>'
    + "".join(f'<circle class="w" cx="{x}" cy="{y}" r="2.4"/>' for x, y in
              [(300, 148), (322, 124), (346, 132), (362, 108), (372, 150), (352, 176), (322, 172)]),

    "kato": '<ellipse class="d" cx="47" cy="292" rx="36" ry="4"/>'
    + '<path class="d" d="M22 260 H72 V275 Q72 291 47 291 Q22 291 22 275Z '
      'M72 264 q15 0 15 10 q0 10 -15 10 v-5 q9 0 9 -5 q0 -5 -9 -5Z"/>'
    + '<rect class="g" x="22" y="258" width="50" height="3" rx="1.5" opacity=".7"/>' + steam(36, 48, 60, y=252)
    + bean(304, 128, 20) + bean(336, 156, -30) + bean(318, 196, 60) + bean(362, 118, -10) + bean(366, 190, 35),
}

src = open(path, encoding="utf-8").read()
head, body = src.split("const TEACHERS = ", 1)
data = json.loads(body.rstrip().rstrip(";"))
for k, v in M.items():
    data[k]["motif"] = v
open(path, "w", encoding="utf-8").write(head + "const TEACHERS = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n")
print("motifs:", list(M))
