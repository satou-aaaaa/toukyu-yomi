// 星の等級よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、国立天文台などの天文学辞典「等級」「絶対等級」（下の SRC）に書いてあることだけ（2026-11-23 に読んだ。要点は共有フォルダ games/toukyu-research.md）。
// 扱うのは「星の明るさの数え方（等級）」だけ。星座（星座つなぎ seiza-tsunagi）・惑星（太陽系くらべ taiyokei-kurabe）・月（月の形よみ tsuki-katachi）とは重ねない。
// 1問は、2つの星の等級を見て明るさが何倍ちがうかを選ぶ（正解したら2段目「暗いほうの星は肉眼で見える？」）か、等級のしくみの問いに答える。
// 何倍かは「1等級の違いは明るさの比で約2.512倍（100の5乗根）」から、等級の差の数だけかけた値（四捨五入）。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    tokyu: ["天文学辞典「等級」", "https://astro-dic.jp/magnitude/"],
    zettai: ["天文学辞典「絶対等級」", "https://astro-dic.jp/absolute-magnitude/"],
  };

  // 等級の差（1〜6）ごとの明るさの比。1等級で約2.512倍なので、差の数だけかけて丸めた
  const LEVELS = ["約2.5倍", "約6.3倍", "約16倍", "約40倍", "100倍", "約250倍"];
  const stageOf = (d) => d - 1;
  const RANGE = ["1等級の差", "2等級の差", "3等級の差", "4等級の差", "5等級の差", "6等級の差"];

  // 2段目「暗いほうの星は肉眼で見える？」の3つ（暗いほうの星の等級で決まる。昔からの決め方で、肉眼で見える最も暗い星が6等星）
  const GROUPS = {
    mieru: { name: "肉眼で見える", sub: "6等星より明るい" },
    yatto: { name: "肉眼でやっと見える", sub: "見える星でいちばん暗い" },
    mienai: { name: "肉眼では見えない", sub: "6等星より暗い" },
  };
  const GRP_WHY = {
    mieru: "昔からの決め方では、肉眼で見える最も暗い星を6等星としました。それより数が小さい星は明るいので、肉眼で見えます。",
    yatto: "昔からの決め方では、肉眼で見える最も暗い星を6等星としました。6等星は肉眼でやっと見える明るさです。",
    mienai: "昔からの決め方では、肉眼で見える最も暗い星を6等星としました。それより数が大きい星は暗く、肉眼では見えません。",
  };
  const grpOf = (b) => (b < 6 ? "mieru" : b === 6 ? "yatto" : "mienai");

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { kurabe: "明るさくらべ", kazu: "等級の数え方", zettai: "絶対等級", rekishi: "等級のなりたち" };
  const mag = (n) => (n < 0 ? "−" + -n : String(n)) + "等";

  // 何倍の選び肢：やさしいは3つ、ふつう・むずかしいは4つ。やさしいは答えのとなりを1つまでにする。むずかしいは答えのとなりを必ず入れる
  function distract(R, a, lv) {
    const all = LEVELS.map((_, i) => i).filter((i) => i !== a), nb = all.filter((i) => Math.abs(i - a) === 1), far = all.filter((i) => Math.abs(i - a) >= 2);
    if (lv === 0) return far.length >= 2 ? pickN(R, far, 2) : [...far, ...pickN(R, nb, 2 - far.length)];
    if (lv === 2) { const n1 = pickN(R, nb, 1); return [...n1, ...pickN(R, all.filter((i) => !n1.includes(i)), 2)]; }
    return pickN(R, all, 3);
  }
  // 問いの言い方（x・y は2つの星の等級。どちらを先に書くかも種で決める）
  const SIT = [
    (x, y) => `星Aは${x}、星Bは${y}。明るいほうは、暗いほうの何倍明るい？`,
    (x, y) => `${x}の星と${y}の星。明るさは何倍ちがう？`,
    (x, y) => `星図に${x}の星と${y}の星がある。明るさの比は？`,
    (x, y) => `望遠鏡で${x}と${y}の2つの星を見た。明るさは何倍ちがう？`,
  ];
  function lvl(a, b) {
    const st = stageOf(b - a);
    return (R, lv) => {
      const si = ri(R, 0, SIT.length - 1), sw = ri(R, 0, 1), ds = distract(R, st, lv);
      const q = sw ? SIT[si](mag(b), mag(a)) : SIT[si](mag(a), mag(b));
      return { type: "act", media: MEDIA.kurabe, q, opts: shuffle(R, [st, ...ds]).map((i) => LEVELS[i]), ans: LEVELS[st], rev: false, v: `${si}.${sw}:${ds.join(".")}` };
    };
  }
  const enc = (n) => (n < 0 ? "m" + -n : String(n));
  // a は明るいほう（数が小さい）、b は暗いほうの等級
  const T = (lv, a, b, look) => {
    const st = stageOf(b - a), g = grpOf(b);
    return { id: `s${enc(a)}x${enc(b)}`, lv, a: st, ans: LEVELS[st], grp: g, col: "kurabe", name: `${mag(a)}と${mag(b)}：${LEVELS[st]}`, look, key: `${RANGE[st]}は、明るさで${LEVELS[st]}です。1等級ごとに約2.5倍をかけます。`,
      why: `${mag(a)}と${mag(b)}は${RANGE[st]}です。1等級の違いは約2.512倍なので、${b - a}回かけて${LEVELS[st]}です。`, src: ["tokyu"], make: lvl(a, b) };
  };
  // しくみの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(col, sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = pickN(R, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA[col], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, col, src, name, look, key, why, sit, ans, ws) => ({ id, lv, a: -1, ans, grp: null, col, name, look, key, why, src: [src], make: fact(col, sit, ans, ws) });

  const KINDS = [
    // ---- やさしい ----
    T(0, 1, 2, "1等級だけちがいます。"),
    T(0, 1, 6, "1等と6等は5等級ちがいます。"),
    T(0, 2, 4, "2等級ちがいます。"),
    F("akarui", 0, "kazu", "tokyu", "明るい星ほど等級の数は小さい", "1等星と6等星、どちらが明るい？", "明るい天体ほど、等級の値は小さくなります。",
      "等級は明るさを測る単位です。明るい天体ほど等級の値は小さくなり、とても明るいとマイナスになります。",
      ["明るい星ほど、等級の数はどうなる？", "等級の数と星の明るさ。正しいのは？", "星が明るくなると、等級の値は？"], "小さくなる", ["大きくなる", "変わらない", "必ず10より大きい", "明るさとは関係ない", "必ず0になる"]),
    F("roku", 0, "rekishi", "tokyu", "肉眼で見える最も暗い星を6等星とした", "目で見える星のいちばん暗いもの。", "昔からの決め方では、肉眼で見える最も暗い星を6等星としました。",
      "昔からの決め方では、いちばん明るい星を1等星、肉眼で見える最も暗い星を6等星としました。今の等級もこれを受けついでいます。",
      ["昔からの決め方で、肉眼で見える最も暗い星は何等星？", "肉眼でやっと見える暗い星を、昔は何等星とした？", "伝統的な等級で、肉眼で見えるいちばん暗い星は？"], "6等星", ["1等星", "3等星", "10等星", "0等星", "20等星"]),
    F("ichi", 0, "rekishi", "tokyu", "最も明るい星を1等星とした", "数がいちばん小さいのが明るい星。", "昔からの決め方では、いちばん明るい星を1等星としました。",
      "昔からの決め方では、いちばん明るい星を1等星、肉眼で見える最も暗い星を6等星としました。",
      ["昔からの決め方で、いちばん明るい星は何等星とした？", "伝統的な等級で、最も明るい星のグループは？", "昔の星の分け方で、いちばん明るい星は？"], "1等星", ["6等星", "10等星", "3等星", "5等星", "100等星"]),
    // ---- ふつう ----
    T(1, 0, 3, "3等級ちがいます。"),
    T(1, 3, 7, "4等級ちがいます。"),
    T(1, 2, 8, "6等級ちがいます。"),
    T(1, 1, 5, "4等級ちがいます。"),
    T(1, 4, 6, "2等級ちがいます。"),
    F("vega", 1, "kazu", "tokyu", "ベガ等級ではベガが0等", "こと座の明るい星です。", "こと座のベガを等級の標準星とするベガ等級では、ベガは決まりで0等星です。",
      "こと座のベガ（織女星）を等級の標準星とするベガ等級では、ベガは定義によって0等星です。",
      ["ベガ等級で、決まりにより0等とされる星は？", "等級の標準星として使われる、こと座の星は？", "ベガ等級の基準になる星は？"], "こと座のベガ", ["こぐま座の北極星", "太陽", "オリオン座のリゲル", "さそり座のアンタレス", "月"]),
    F("r2512", 1, "kazu", "tokyu", "1等級の違いは約2.512倍", "5回かけると100倍になる数です。", "1等級の違いは、明るさの比で100の5乗根、約2.512倍です。",
      "1等級の違いは明るさの比で100の5乗根、約2.512倍です。5等級ちがうと100倍になります。",
      ["1等級ちがうと、明るさは約何倍ちがう？", "等級が1つちがう2つの星。明るさの比は？", "1等級の違いは、明るさの比でいくつ？"], "約2.512倍", ["2倍ちょうど", "10倍", "100倍", "約1.5倍", "約5倍"]),
    F("juubai", 1, "kazu", "tokyu", "明るさ10倍で等級は2.5等ちがう", "100倍で5等。その半分です。", "明るさの比が10倍、100倍、1000倍となるにつれ、等級は2.5等、5等、7.5等と変わります。",
      "明るさの比が10倍、100倍、1000倍となるにつれ、等級は2.5等、5等、7.5等と変わります。",
      ["明るさが10倍ちがうと、等級は何等ちがう？", "明るさの比が10倍の2つの星。等級の差は？", "10倍明るい星は、等級がいくつ小さい？"], "2.5等", ["1等", "10等", "5等", "0.5等", "7.5等"]),
    F("hyaku", 1, "kazu", "tokyu", "明るさ100倍で等級は5等ちがう", "1等星と6等星の差です。", "明るさの比が100倍になると、等級は5等ちがいます。",
      "明るさの比が10倍、100倍、1000倍となるにつれ、等級は2.5等、5等、7.5等と変わります。",
      ["明るさが100倍ちがうと、等級は何等ちがう？", "明るさの比が100倍の2つの星。等級の差は？", "100倍明るい星は、等級がいくつ小さい？"], "5等", ["2.5等", "100等", "10等", "1等", "7.5等"]),
    F("zettai", 1, "zettai", "zettai", "絶対等級は10パーセクから見た等級", "どの星も同じ距離に置いて比べます。", "絶対等級は、天体を10パーセク（32.6光年）の距離から見た場合の見かけの等級です。",
      "絶対等級は、天体を10パーセク（32.6光年）の距離から見た場合の見かけの等級です。天体の真の明るさを表します。",
      ["絶対等級は、天体を何パーセクの距離から見たときの等級？", "絶対等級で、星を置いて比べる距離は？", "天体の真の明るさを表す絶対等級。そろえる距離は？"], "10パーセク", ["1パーセク", "100パーセク", "地球から見たままの距離", "太陽までの距離", "1000パーセク"]),
    // ---- むずかしい ----
    T(2, -1, 4, "−1等から4等まで数えます。"),
    T(2, -1, 2, "−1等から2等まで数えます。"),
    T(2, 0, 6, "0等から6等まで数えます。"),
    T(2, 5, 9, "5等から9等まで数えます。"),
    T(2, -2, 3, "−2等から3等まで数えます。"),
    T(2, 6, 7, "6等と7等は1等級ちがいます。"),
    F("minus", 2, "kazu", "tokyu", "ベガの10倍明るい天体は−2.5等", "明るいほど数は小さくなります。", "ベガ（0等）の10倍の明るさの天体は、−2.5等です。",
      "ベガ等級ではベガは0等です。ベガの100分の1の明るさの天体は5等、10倍の明るさの天体は−2.5等になります。",
      ["ベガ（0等）の10倍の明るさの天体は何等？", "0等のベガより10倍明るい天体の等級は？", "ベガ等級で、ベガの10倍明るい天体は？"], "−2.5等", ["2.5等", "10等", "−10等", "−5等", "5等"]),
    F("vega100", 2, "kazu", "tokyu", "ベガの100分の1の明るさは5等", "100倍で5等ちがいます。", "ベガ（0等）の100分の1の明るさの天体は、5等です。",
      "ベガ等級ではベガは0等です。ベガの100分の1の明るさの天体は5等、10倍の明るさの天体は−2.5等になります。",
      ["ベガ（0等）の100分の1の明るさの天体は何等？", "0等のベガより100倍暗い天体の等級は？", "ベガ等級で、ベガの100分の1の明るさの天体は？"], "5等", ["−5等", "100等", "2.5等", "1等", "10等"]),
    F("sen", 2, "kazu", "tokyu", "明るさ1000倍で等級は7.5等ちがう", "10倍ごとに2.5等ずつです。", "明るさの比が1000倍になると、等級は7.5等ちがいます。",
      "明るさの比が10倍、100倍、1000倍となるにつれ、等級は2.5等、5等、7.5等と変わります。",
      ["明るさが1000倍ちがうと、等級は何等ちがう？", "明るさの比が1000倍の2つの星。等級の差は？", "1000倍明るい星は、等級がいくつ小さい？"], "7.5等", ["10等", "5等", "15等", "3等", "1000等"]),
    F("pc326", 2, "zettai", "zettai", "10パーセクは32.6光年", "絶対等級でそろえる距離です。", "絶対等級でそろえる10パーセクは、32.6光年です。",
      "絶対等級は、天体を10パーセク（10pc＝32.6光年）の距離から見た場合の見かけの等級です。",
      ["絶対等級でそろえる10パーセクは、何光年？", "10パーセクを光年にすると？", "絶対等級の距離「10パーセク」は約何光年？"], "32.6光年", ["10光年", "3.26光年", "326光年", "1光年", "100光年"]),
    F("taiyo", 2, "zettai", "zettai", "太陽の絶対等級は＋4.82等（Vバンド）", "地球からはまぶしい太陽も、遠くに置くと…", "Vバンドで、太陽の絶対等級は＋4.82等です。",
      "10パーセクの距離に置くと、太陽はVバンドで＋4.82等です。地球から見るとまぶしい太陽も、遠くでは目立たない星です。",
      ["Vバンドで、太陽の絶対等級は？", "太陽を10パーセクの距離に置いたときの等級（Vバンド）は？", "太陽の絶対等級（Vバンド）にいちばん近いのは？"], "＋4.82等", ["−26等", "0等", "−7.2等", "＋15等", "＋1.0等"]),
    F("deneb", 2, "zettai", "zettai", "デネブの絶対等級は−7.2等", "太陽よりずっと明るい星です。", "Vバンドで、デネブの絶対等級は−7.2等です。",
      "Vバンドで、太陽の絶対等級は＋4.82等、デネブの絶対等級は−7.2等です。",
      ["Vバンドで、デネブの絶対等級は？", "デネブを10パーセクの距離に置いたときの等級（Vバンド）は？", "デネブの絶対等級にいちばん近いのは？"], "−7.2等", ["＋4.82等", "0等", "＋7.2等", "−26等", "＋1.3等"]),
    F("deneb6", 2, "zettai", "zettai", "デネブは太陽の6万倍ほど明るい", "絶対等級の差は約12等です。", "デネブの真の明るさは、Vバンドで太陽の6万倍ほどです。",
      "太陽の絶対等級は＋4.82等、デネブは−7.2等です。この差から、デネブの明るさは太陽の6万倍ほどと分かります。",
      ["Vバンドで、デネブの真の明るさは太陽の約何倍？", "絶対等級でくらべると、デネブは太陽の何倍ほど明るい？", "デネブと太陽。真の明るさの比にいちばん近いのは？"], "6万倍ほど", ["12倍ほど", "100倍ほど", "60倍ほど", "600万倍ほど", "同じくらい"]),
    F("pogson", 2, "rekishi", "tokyu", "1856年ポグソンが等級差を決めた", "1等級を約2.512倍と決めた人です。", "1856年にポグソンが等級差を数で決めましたが、昔からの1等星〜6等星の尺度を受けつぎました。",
      "1856年にポグソンが等級の差を数で決めました。そのとき、昔からの1等星〜6等星の尺度を受けつぎました。",
      ["1856年に、等級の差を数で決めた人は？", "1等級の違いを約2.512倍と決めたのはだれ？", "等級差の定量的な決め方をつくったのは？"], "ポグソン", ["ガリレオ", "ニュートン", "ケプラー", "コペルニクス", "ハッブル"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "s1x2|2026-11-24:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: k.grp ? GRP_WHY[k.grp] : "", src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から：上級の種類は前の日と重ならないよう回して選ぶ（2026-12-22 上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const TKY = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, LEVELS, RANGE, ORGS: LEVELS, MEDIA, stageOf, grpOf, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = TKY; else root.TKY = TKY;
})(typeof self !== "undefined" ? self : this);
