// Card data for card.html?id=<teacher id>. To switch a teacher from photo to 3D render,
// change its `image` to the render's path (a transparent PNG works best).
const TEACHERS = {
  "suzuki": {
    "no": "001",
    "name": "鈴木先生",
    "hue": 180,
    "tag": "動物好き ／ レア出現",
    "badge": "🐕",
    "item": "愛犬のキーホルダー",
    "stats": [
      [
        "見かけやすさ",
        "レア（構内の目撃は貴重）"
      ],
      [
        "愛犬",
        "ボーダーコリー×2"
      ],
      [
        "好きなもの",
        "動物ぜんぶ"
      ]
    ],
    "memo": "2匹のボーダーコリーを愛する無類の動物好き。シルエットゆえに、見つけづらいと言われており、構内での目撃情報は貴重。",
    "note": "※ボーダーコリー飼ってみたいな",
    "itemIcon": "<svg width=\"34\" height=\"34\" viewBox=\"0 0 34 34\" aria-hidden=\"true\"><circle cx=\"17\" cy=\"6\" r=\"4\" fill=\"none\" stroke=\"#e8c27a\" stroke-width=\"1.8\"/><path d=\"M17 10 L10 16 M17 10 L24 16\" stroke=\"#e8c27a\" stroke-width=\"1.2\"/><g transform=\"translate(10 23)\"><path d=\"M-6 -4 L-7 -10 L-2 -6 Z M6 -4 L7 -10 L2 -6 Z\" fill=\"#1d1d24\"/><ellipse cx=\"0\" cy=\"0\" rx=\"6.5\" ry=\"6\" fill=\"#1d1d24\"/><path d=\"M-1.2 -6 H1.2 L2.4 6 H-2.4 Z\" fill=\"#fff\"/><ellipse cx=\"0\" cy=\"3.6\" rx=\"3.6\" ry=\"2.6\" fill=\"#fff\"/><circle cx=\"-2.8\" cy=\"-1\" r=\".9\" fill=\"#fff\"/><circle cx=\"2.8\" cy=\"-1\" r=\".9\" fill=\"#fff\"/><circle cx=\"0\" cy=\"2.4\" r=\"1\" fill=\"#1d1d24\"/></g><g transform=\"translate(24 23)\"><path d=\"M-6 -4 L-7 -10 L-2 -6 Z M6 -4 L7 -10 L2 -6 Z\" fill=\"#1d1d24\"/><ellipse cx=\"0\" cy=\"0\" rx=\"6.5\" ry=\"6\" fill=\"#1d1d24\"/><path d=\"M-1.2 -6 H1.2 L2.4 6 H-2.4 Z\" fill=\"#fff\"/><ellipse cx=\"0\" cy=\"3.6\" rx=\"3.6\" ry=\"2.6\" fill=\"#fff\"/><circle cx=\"-2.8\" cy=\"-1\" r=\".9\" fill=\"#fff\"/><circle cx=\"2.8\" cy=\"-1\" r=\".9\" fill=\"#fff\"/><circle cx=\"0\" cy=\"2.4\" r=\"1\" fill=\"#1d1d24\"/></g></svg>",
    "itemIconBg": "radial-gradient(circle at 50% 40%, #ffffff, #c9d6f0)",
    "image": "../public/teachers/suzuki.png",
    "motif": "<g transform=\"translate(14 292) scale(1.05)\"><path class=\"d\" d=\"M0 0 L2 -12 Q1 -19 8 -20 L27 -20 Q30 -27 34 -28 L36 -34 L39 -28 Q45 -27 46 -21 L42 -19 Q38 -16 37 -12 L38 0 L34 0 L32 -10 L12 -10 L10 0 L6 0 L7 -10 L4 -9 L3 0 Z M3 -16 Q-7 -22 -10 -12 Q-4 -17 3 -12 Z\"/><circle class=\"g\" cx=\"40\" cy=\"-24\" r=\"1\"/></g><g transform=\"translate(64 292) scale(0.9)\"><path class=\"d\" d=\"M0 0 L2 -12 Q1 -19 8 -20 L27 -20 Q30 -27 34 -28 L36 -34 L39 -28 Q45 -27 46 -21 L42 -19 Q38 -16 37 -12 L38 0 L34 0 L32 -10 L12 -10 L10 0 L6 0 L7 -10 L4 -9 L3 0 Z M3 -16 Q-7 -22 -10 -12 Q-4 -17 3 -12 Z\"/><circle class=\"g\" cx=\"40\" cy=\"-24\" r=\"1\"/></g><g class=\"g\" transform=\"translate(300 236)\"><ellipse cx=\"0\" cy=\"0\" rx=\"4.5\" ry=\"3.8\"/><circle cx=\"-4.5\" cy=\"-5.5\" r=\"1.8\"/><circle cx=\"-1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"4.5\" cy=\"-5.5\" r=\"1.8\"/></g><g class=\"g\" transform=\"translate(318 212)\"><ellipse cx=\"0\" cy=\"0\" rx=\"4.5\" ry=\"3.8\"/><circle cx=\"-4.5\" cy=\"-5.5\" r=\"1.8\"/><circle cx=\"-1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"4.5\" cy=\"-5.5\" r=\"1.8\"/></g><g class=\"g\" transform=\"translate(304 188)\"><ellipse cx=\"0\" cy=\"0\" rx=\"4.5\" ry=\"3.8\"/><circle cx=\"-4.5\" cy=\"-5.5\" r=\"1.8\"/><circle cx=\"-1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"4.5\" cy=\"-5.5\" r=\"1.8\"/></g><g class=\"g\" transform=\"translate(326 166)\"><ellipse cx=\"0\" cy=\"0\" rx=\"4.5\" ry=\"3.8\"/><circle cx=\"-4.5\" cy=\"-5.5\" r=\"1.8\"/><circle cx=\"-1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"4.5\" cy=\"-5.5\" r=\"1.8\"/></g><g class=\"g\" transform=\"translate(312 142)\"><ellipse cx=\"0\" cy=\"0\" rx=\"4.5\" ry=\"3.8\"/><circle cx=\"-4.5\" cy=\"-5.5\" r=\"1.8\"/><circle cx=\"-1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"4.5\" cy=\"-5.5\" r=\"1.8\"/></g><g class=\"g\" transform=\"translate(334 118)\"><ellipse cx=\"0\" cy=\"0\" rx=\"4.5\" ry=\"3.8\"/><circle cx=\"-4.5\" cy=\"-5.5\" r=\"1.8\"/><circle cx=\"-1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"1.6\" cy=\"-8\" r=\"1.8\"/><circle cx=\"4.5\" cy=\"-5.5\" r=\"1.8\"/></g>"
  },
  "osawa": {
    "no": "002",
    "name": "大澤先生",
    "hue": 48,
    "tag": "カフェイン系 ／ 熟睡タイプ",
    "badge": "💤",
    "item": "睡眠薬",
    "stats": [
      [
        "見かけやすさ",
        "毎日（1本注入後）"
      ],
      [
        "カフェイン耐性",
        "S+"
      ],
      [
        "翼",
        "授かったまま熟睡"
      ]
    ],
    "memo": "毎日Red bullを一本注入して稼働している。しかし、翼を授かったまま普通に熟睡できることが判明。カフェインへの耐性はS+",
    "note": "※もはやただの高級炭酸ジュース",
    "itemIcon": "<svg width=\"26\" height=\"34\" viewBox=\"0 0 26 34\" aria-hidden=\"true\"><defs><linearGradient id=\"cn\" x1=\"0\" x2=\"1\"><stop offset=\"0\" stop-color=\"#8a9bb8\"/><stop offset=\".35\" stop-color=\"#eef3fb\"/><stop offset=\".6\" stop-color=\"#b9c6dc\"/><stop offset=\"1\" stop-color=\"#6d7f9e\"/></linearGradient></defs><rect x=\"4\" y=\"3\" width=\"18\" height=\"29\" rx=\"3\" fill=\"url(#cn)\"/><rect x=\"4\" y=\"11\" width=\"18\" height=\"12\" fill=\"#2747b8\"/><path d=\"M14 12 L10 18 H13 L11.5 22.5 L16.5 16 H13.5 Z\" fill=\"#ffd23d\"/><rect x=\"6\" y=\"1\" width=\"14\" height=\"3\" rx=\"1.5\" fill=\"#c9d3e4\"/></svg>",
    "image": "../public/teachers/osawa.png",
    "motif": "<path class=\"g\" transform=\"translate(322 100) scale(1.3)\" d=\"M0 0 L-8 16 L-1 16 L-6 32 L8 11 L1 11 L6 0 Z\"/><path class=\"g\" transform=\"translate(356 168) scale(0.9)\" d=\"M0 0 L-8 16 L-1 16 L-6 32 L8 11 L1 11 L6 0 Z\"/><text class=\"g\" x=\"30\" y=\"150\" font-size=\"26\" font-weight=\"900\">Z</text><text class=\"g\" x=\"56\" y=\"122\" font-size=\"19\" font-weight=\"900\">z</text><text class=\"g\" x=\"76\" y=\"100\" font-size=\"14\" font-weight=\"900\">z</text><rect class=\"d\" x=\"24\" y=\"262\" width=\"16\" height=\"30\" rx=\"3\"/><rect class=\"d\" x=\"46\" y=\"268\" width=\"14\" height=\"24\" rx=\"3\"/><rect class=\"d\" x=\"66\" y=\"281\" width=\"26\" height=\"11\" rx=\"3\"/><path class=\"g\" transform=\"translate(32 268) scale(0.45)\" d=\"M0 0 L-8 16 L-1 16 L-6 32 L8 11 L1 11 L6 0 Z\"/>"
  },
  "yagi": {
    "no": "003",
    "name": "八木先生",
    "hue": 145,
    "tag": "投資家 ／ パパ系",
    "badge": "🏍️",
    "item": "メガネ（実物）",
    "stats": [
      [
        "見かけやすさ",
        "平日のみ（土日は家族と）"
      ],
      [
        "物欲",
        "0（センサー欠落）"
      ],
      [
        "好きなもの",
        "投資と家族"
      ]
    ],
    "memo": "投資と家族への愛で構成されている極めてシンプルな生き物。物欲センサーが完全に欠落している。最近の悩みは娘にパパよりママのほうが好きと言われていること。",
    "note": "※どんまい",
    "itemIcon": "👓",
    "image": "../public/teachers/yagi.png",
    "motif": "<polyline class=\"s\" points=\"288,236 302,222 315,229 330,200 344,209 360,176 380,152\"/><path class=\"g\" d=\"M384 148 l-12 1 l7 10z\"/><rect class=\"g\" x=\"296\" y=\"236\" width=\"4\" height=\"14\" rx=\"1\" opacity=\".7\"/><rect class=\"g\" x=\"310\" y=\"226\" width=\"4\" height=\"16\" rx=\"1\" opacity=\".7\"/><rect class=\"g\" x=\"324\" y=\"214\" width=\"4\" height=\"18\" rx=\"1\" opacity=\".7\"/><rect class=\"g\" x=\"338\" y=\"206\" width=\"4\" height=\"18\" rx=\"1\" opacity=\".7\"/><rect class=\"g\" x=\"352\" y=\"190\" width=\"4\" height=\"22\" rx=\"1\" opacity=\".7\"/><rect class=\"g\" x=\"366\" y=\"170\" width=\"4\" height=\"26\" rx=\"1\" opacity=\".7\"/><circle class=\"g\" cx=\"36\" cy=\"150\" r=\"7\"/><text class=\"d\" x=\"36\" y=\"153.5\" font-size=\"9\" font-weight=\"900\" text-anchor=\"middle\">¥</text><circle class=\"g\" cx=\"66\" cy=\"176\" r=\"7\"/><text class=\"d\" x=\"66\" y=\"179.5\" font-size=\"9\" font-weight=\"900\" text-anchor=\"middle\">¥</text><circle class=\"g\" cx=\"46\" cy=\"206\" r=\"7\"/><text class=\"d\" x=\"46\" y=\"209.5\" font-size=\"9\" font-weight=\"900\" text-anchor=\"middle\">¥</text><circle class=\"d\" cx=\"26\" cy=\"282\" r=\"10\"/><circle class=\"d\" cx=\"74\" cy=\"282\" r=\"10\"/><path class=\"d\" d=\"M26 282 L40 264 L62 264 L74 282 L66 282 L58 272 L44 272 L32 282Z M36 262 L48 256 L60 258 L58 264 L40 266Z M60 262 L66 254 L70 256 L64 264Z\"/><circle class=\"g\" cx=\"26\" cy=\"282\" r=\"3\"/><circle class=\"g\" cx=\"74\" cy=\"282\" r=\"3\"/>"
  },
  "ohashi": {
    "no": "004",
    "name": "大橋先生",
    "hue": 325,
    "tag": "推し活系 ／ うどん好き",
    "badge": "🍜",
    "item": "ペンライト",
    "stats": [
      [
        "見かけやすさ",
        "高崎駅の丸亀製麺"
      ],
      [
        "生きがい",
        "推し（アイドル）"
      ],
      [
        "主食",
        "うどん"
      ]
    ],
    "memo": "推し（アイドル）が生きがい。主食はうどんで、高崎駅の丸亀製麺にて麺をすする姿がたびたび目撃されている。",
    "note": "※私の推しは=LOVE",
    "itemIcon": "<svg width=\"30\" height=\"34\" viewBox=\"0 0 30 34\" aria-hidden=\"true\"><defs><linearGradient id=\"pl\" x1=\"0\" x2=\"0\" y1=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".35\" stop-color=\"#ff7ac8\"/><stop offset=\"1\" stop-color=\"#ff3d9a\"/></linearGradient></defs><g transform=\"rotate(25 15 17)\"><rect x=\"12\" y=\"2\" width=\"7\" height=\"19\" rx=\"3.5\" fill=\"url(#pl)\" style=\"filter:drop-shadow(0 0 4px #ff5fb8)\"/><rect x=\"11.5\" y=\"20\" width=\"8\" height=\"11\" rx=\"2\" fill=\"#3a3f5c\"/><rect x=\"13.5\" y=\"23\" width=\"4\" height=\"2\" rx=\"1\" fill=\"#9aa3c7\"/></g></svg>",
    "image": "../public/teachers/ohashi.png",
    "motif": "<polygon class=\"beam\" points=\"6,300 30,300 205,18 168,12\"/><polygon class=\"beam\" points=\"394,300 370,300 195,18 232,12\"/><path class=\"g\" transform=\"translate(42 128) scale(1.3)\" d=\"M0 3 C0 -2 -7 -2 -7 3 C-7 7 0 11 0 13 C0 11 7 7 7 3 C7 -2 0 -2 0 3Z\"/><path class=\"g\" transform=\"translate(76 100) scale(0.9)\" d=\"M0 3 C0 -2 -7 -2 -7 3 C-7 7 0 11 0 13 C0 11 7 7 7 3 C7 -2 0 -2 0 3Z\"/><path class=\"g\" transform=\"translate(58 172) scale(1.0)\" d=\"M0 3 C0 -2 -7 -2 -7 3 C-7 7 0 11 0 13 C0 11 7 7 7 3 C7 -2 0 -2 0 3Z\"/><path class=\"g\" transform=\"translate(330 150) scale(1.1)\" d=\"M0 3 C0 -2 -7 -2 -7 3 C-7 7 0 11 0 13 C0 11 7 7 7 3 C7 -2 0 -2 0 3Z\"/><path class=\"g\" transform=\"translate(358 200) scale(0.8)\" d=\"M0 3 C0 -2 -7 -2 -7 3 C-7 7 0 11 0 13 C0 11 7 7 7 3 C7 -2 0 -2 0 3Z\"/><path class=\"d\" d=\"M18 270 H94 Q92 292 56 292 Q20 292 18 270Z\"/><rect class=\"g\" x=\"18\" y=\"268\" width=\"76\" height=\"3\" rx=\"1.5\" opacity=\".7\"/><path class=\"s\" d=\"M70 262 L104 226 M76 264 L108 232\"/><path class=\"s\" opacity=\".85\" d=\"M40 262 q-7 -11 0 -22 q7 -11 0 -22\"/><path class=\"s\" opacity=\".85\" d=\"M54 262 q-7 -11 0 -22 q7 -11 0 -22\"/>"
  },
  "shibata": {
    "no": "005",
    "name": "柴田先生",
    "hue": 18,
    "tag": "アウトドア系 ／ キャンプ好き",
    "badge": "⛺",
    "item": "ビデオカメラ",
    "stats": [
      [
        "見かけやすさ",
        "週末のキャンプ場"
      ],
      [
        "好きなもの",
        "キャンプとBBQ"
      ],
      [
        "撮影しているもの",
        "？？？（謎）"
      ]
    ],
    "memo": "キャンプとBBQが大好きなアウトドアタイプ。",
    "note": "※どんなものを撮影しているんだろう？",
    "itemIcon": "📹",
    "image": "../public/teachers/shibata.png",
    "motif": "<path class=\"d\" d=\"M8 292 L44 238 L80 292 Z\"/><path class=\"g\" d=\"M44 292 L44 260 L56 292Z\" opacity=\".9\"/><path d=\"M86 292 L108 284 M88 284 L110 292\" stroke=\"#03040c\" stroke-width=\"4\"/><path fill=\"#ffb347\" style=\"filter:drop-shadow(0 0 6px #ff7a1a) drop-shadow(0 0 14px #ff5a00)\" d=\"M98 288 q-11 -12 -1 -30 q3 11 8 13 q6 9 -7 17Z\"/><path class=\"s\" opacity=\".6\" d=\"M99 254 q-8 -14 2 -28 q8 -14 -2 -28\"/><path class=\"s\" d=\"M296 96 h-10 v14 M374 96 h10 v14 M296 220 h-10 v-14 M374 220 h10 v-14\"/><circle cx=\"306\" cy=\"118\" r=\"5\" fill=\"#ff4d4d\" style=\"filter:drop-shadow(0 0 5px #ff2a2a)\"/><text class=\"g\" x=\"316\" y=\"123\" font-size=\"13\" font-weight=\"900\" letter-spacing=\"1\">REC</text>"
  },
  "futamura": {
    "no": "006",
    "name": "二村先生",
    "hue": 205,
    "tag": "パパ系 ／ さんぽ好き",
    "badge": "🚃",
    "item": "息子の大切なおもちゃ",
    "stats": [
      [
        "見かけやすさ",
        "平日のみ（休日は散歩中）"
      ],
      [
        "楽しみ",
        "息子との散歩"
      ],
      [
        "息子のブーム",
        "トミカ・プラレール"
      ]
    ],
    "memo": "最近楽しみにしていることは息子さんとの散歩。息子さんはトミカとプラレールにはまっているらしい。",
    "note": "※次は絶対に仮面ライダー",
    "itemIcon": "🚂",
    "image": "../public/teachers/futamura.png",
    "motif": "<path class=\"s\" d=\"M0 293 H118\"/><rect class=\"d\" x=\"10\" y=\"266\" width=\"30\" height=\"22\" rx=\"3\"/><rect class=\"d\" x=\"30\" y=\"256\" width=\"13\" height=\"12\"/><rect class=\"d\" x=\"14\" y=\"258\" width=\"6\" height=\"10\"/><rect class=\"d\" x=\"46\" y=\"272\" width=\"28\" height=\"16\" rx=\"2\"/><rect class=\"d\" x=\"78\" y=\"272\" width=\"28\" height=\"16\" rx=\"2\"/><rect class=\"g\" x=\"50\" y=\"276\" width=\"6\" height=\"5\" rx=\"1\"/><rect class=\"g\" x=\"62\" y=\"276\" width=\"6\" height=\"5\" rx=\"1\"/><rect class=\"g\" x=\"82\" y=\"276\" width=\"6\" height=\"5\" rx=\"1\"/><rect class=\"g\" x=\"94\" y=\"276\" width=\"6\" height=\"5\" rx=\"1\"/><circle class=\"g\" cx=\"16\" cy=\"290\" r=\"2.6\"/><circle class=\"g\" cx=\"34\" cy=\"290\" r=\"2.6\"/><circle class=\"g\" cx=\"52\" cy=\"290\" r=\"2.6\"/><circle class=\"g\" cx=\"68\" cy=\"290\" r=\"2.6\"/><circle class=\"g\" cx=\"84\" cy=\"290\" r=\"2.6\"/><circle class=\"g\" cx=\"100\" cy=\"290\" r=\"2.6\"/><path class=\"s\" d=\"M282 262 Q330 204 392 150\"/><path class=\"s\" d=\"M300 272 Q348 214 404 162\"/><path class=\"s\" opacity=\".7\" d=\"M292 250 L306 260\"/><path class=\"s\" opacity=\".7\" d=\"M308 230 L322 241\"/><path class=\"s\" opacity=\".7\" d=\"M326 212 L340 223\"/><path class=\"s\" opacity=\".7\" d=\"M346 194 L360 205\"/><path class=\"s\" opacity=\".7\" d=\"M366 178 L380 189\"/>"
  },
  "kano": {
    "no": "007",
    "name": "狩野先生",
    "hue": 268,
    "tag": "ロマンチスト ／ ねむりびと系",
    "badge": "🚗",
    "item": "星空の写真",
    "stats": [
      [
        "見かけやすさ",
        "平日のみ"
      ],
      [
        "すいみん時間",
        "12 時間〜"
      ],
      [
        "出没スポット",
        "夜の山道"
      ]
    ],
    "memo": "星空を求めてドライブに行くロマンチスト。最近の悩みは12時間は寝ないと寝た気がしないという驚異のロングスリーパー。",
    "note": "※私も土日は半日睡眠。",
    "itemIcon": "🌌",
    "image": "../public/teachers/kano.png",
    "motif": "<polygon class=\"beam\" points=\"80,276 170,256 170,296\"/><path class=\"d\" d=\"M8 288 L10 276 Q14 270 24 268 L34 259 H58 L68 268 Q78 270 80 276 L80 288 Z\"/><path class=\"g\" opacity=\".55\" d=\"M37 261 H55 L62 268 H31Z\"/><circle class=\"d\" cx=\"24\" cy=\"289\" r=\"6.5\"/><circle class=\"d\" cx=\"64\" cy=\"289\" r=\"6.5\"/><circle class=\"g\" cx=\"24\" cy=\"289\" r=\"2\"/><circle class=\"g\" cx=\"64\" cy=\"289\" r=\"2\"/><circle class=\"g\" cx=\"79\" cy=\"277\" r=\"2.2\"/><polyline class=\"s\" opacity=\".75\" points=\"300,148 322,124 346,132 362,108\"/><polyline class=\"s\" opacity=\".75\" points=\"346,132 372,150 352,176 322,172 300,148\"/><circle class=\"w\" cx=\"300\" cy=\"148\" r=\"2.4\"/><circle class=\"w\" cx=\"322\" cy=\"124\" r=\"2.4\"/><circle class=\"w\" cx=\"346\" cy=\"132\" r=\"2.4\"/><circle class=\"w\" cx=\"362\" cy=\"108\" r=\"2.4\"/><circle class=\"w\" cx=\"372\" cy=\"150\" r=\"2.4\"/><circle class=\"w\" cx=\"352\" cy=\"176\" r=\"2.4\"/><circle class=\"w\" cx=\"322\" cy=\"172\" r=\"2.4\"/>"
  },
  "kato": {
    "no": "008",
    "name": "加藤先生",
    "hue": 32,
    "tag": "本格派 ／ 優雅な生き物",
    "badge": "☕",
    "item": "手挽きコーヒーミル",
    "stats": [
      [
        "見かけやすさ",
        "コーヒーの香りがする所"
      ],
      [
        "こだわり",
        "豆を挽くところから"
      ],
      [
        "楽しみ方",
        "香りと過程"
      ]
    ],
    "memo": "豆を挽くところから始める本格派。香りや過程そのものを楽しむ優雅な生息スタイル。",
    "note": "※今度飲んでみたいです。",
    "itemIcon": "<svg width=\"30\" height=\"34\" viewBox=\"0 0 30 34\" aria-hidden=\"true\"><path d=\"M15 9 V5 H24\" stroke=\"#c9d3e4\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\"/><circle cx=\"24\" cy=\"5\" r=\"2.4\" fill=\"#8a5a2b\"/><path d=\"M9 10 H21 L19.5 14 H10.5 Z\" fill=\"#c9d3e4\"/><rect x=\"8\" y=\"14\" width=\"14\" height=\"16\" rx=\"1.5\" fill=\"#a86b35\"/><rect x=\"8\" y=\"14\" width=\"14\" height=\"3\" fill=\"#7a4a20\"/><rect x=\"13\" y=\"23\" width=\"4\" height=\"2\" rx=\"1\" fill=\"#e8c27a\"/></svg>",
    "image": "../public/teachers/kato.png",
    "motif": "<ellipse class=\"d\" cx=\"47\" cy=\"292\" rx=\"36\" ry=\"4\"/><path class=\"d\" d=\"M22 260 H72 V275 Q72 291 47 291 Q22 291 22 275Z M72 264 q15 0 15 10 q0 10 -15 10 v-5 q9 0 9 -5 q0 -5 -9 -5Z\"/><rect class=\"g\" x=\"22\" y=\"258\" width=\"50\" height=\"3\" rx=\"1.5\" opacity=\".7\"/><path class=\"s\" opacity=\".85\" d=\"M36 252 q-7 -11 0 -22 q7 -11 0 -22\"/><path class=\"s\" opacity=\".85\" d=\"M48 252 q-7 -11 0 -22 q7 -11 0 -22\"/><path class=\"s\" opacity=\".85\" d=\"M60 252 q-7 -11 0 -22 q7 -11 0 -22\"/><g transform=\"translate(304 128) rotate(20)\"><ellipse class=\"g\" rx=\"6\" ry=\"8.5\"/><path d=\"M0 -7 Q-3 0 0 7\" stroke=\"#2a1606\" stroke-width=\"1.6\" fill=\"none\"/></g><g transform=\"translate(336 156) rotate(-30)\"><ellipse class=\"g\" rx=\"6\" ry=\"8.5\"/><path d=\"M0 -7 Q-3 0 0 7\" stroke=\"#2a1606\" stroke-width=\"1.6\" fill=\"none\"/></g><g transform=\"translate(318 196) rotate(60)\"><ellipse class=\"g\" rx=\"6\" ry=\"8.5\"/><path d=\"M0 -7 Q-3 0 0 7\" stroke=\"#2a1606\" stroke-width=\"1.6\" fill=\"none\"/></g><g transform=\"translate(362 118) rotate(-10)\"><ellipse class=\"g\" rx=\"6\" ry=\"8.5\"/><path d=\"M0 -7 Q-3 0 0 7\" stroke=\"#2a1606\" stroke-width=\"1.6\" fill=\"none\"/></g><g transform=\"translate(366 190) rotate(35)\"><ellipse class=\"g\" rx=\"6\" ry=\"8.5\"/><path d=\"M0 -7 Q-3 0 0 7\" stroke=\"#2a1606\" stroke-width=\"1.6\" fill=\"none\"/></g>"
  }
};
