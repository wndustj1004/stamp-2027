/* 워드 클라우드. 큰 말부터 가운데에 놓고, 겹치지 않는 가장 가까운 자리를 찾아 바깥으로 나갑니다. */
(function () {
  'use strict';

  const FONT = '"Noto Sans KR Web", "Noto Sans KR Web Rest", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const pen = document.createElement('canvas').getContext('2d');
  const SPOTS = 1500;

  // 나온 쪽지 수가 많을수록 큽니다. 한 장에만 나온 말은 불편한 점을 조금 더 크게 둡니다.
  function scaleOf(w) { return 1 + .8 * Math.pow(w.n - 1, .75) + (w.trouble ? .22 : 0); }
  function weightOf(s) { return s >= 1.7 ? 700 : 500; }

  function measure(words, narrow) {
    return words.map(function (w, i) {
      const s = scaleOf(w);
      pen.font = weightOf(s) + ' 100px ' + FONT;
      const len = Array.from(w.word).length;
      const long = pen.measureText(w.word).width / 100 - .02 * len;
      const stand = i > 3 && i % (narrow ? 6 : 5) === 1 && len <= 5;
      return { word: w.word, n: w.n, s: s, weight: weightOf(s), stand: stand, w: stand ? 1 : long, h: stand ? long : 1 };
    });
  }

  function place(items, W, H, unit) {
    const a = W / 2;
    const b = H / 2;
    const put = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const hw = it.w * it.s * unit / 2;
      const hh = it.h * it.s * unit / 2;
      const gap = Math.max(5, it.s * unit * .13);
      let spot = null;
      for (let t = 0; t < SPOTS && !spot; t++) {
        const r = Math.sqrt(t / SPOTS);
        const x = a * r * Math.cos(t * 2.39996);
        const y = b * r * Math.sin(t * 2.39996);
        // 모서리가 둥근 타원 안쪽인지
        if (Math.pow((Math.abs(x) + hw) / a, 2.5) + Math.pow((Math.abs(y) + hh) / b, 2.5) > 1) continue;
        const hit = put.some(function (p) { return Math.abs(p.x - x) < p.hw + hw + gap && Math.abs(p.y - y) < p.hh + hh + gap; });
        if (!hit) spot = { x: x, y: y, hw: hw, hh: hh };
      }
      if (!spot) return null;
      put.push(spot);
    }
    return put;
  }

  /** box 안을 words로 채웁니다. */
  function draw(box, words) {
    const W = box.clientWidth - 24;
    const H = box.clientHeight - 24;
    const narrow = W < 560;
    let items = measure(words.slice(0, narrow ? 26 : 44), narrow);
    const min = narrow ? 14.5 : 17;
    let unit = 0;
    let spots = null;
    while (items.length && !spots) {
      const area = items.reduce(function (sum, it) { return sum + it.w * it.h * it.s * it.s; }, 0);
      unit = Math.min((narrow ? 27 : 46) * (items.length < 14 ? 1.45 : 1), Math.sqrt(W * H * .8 / area));
      for (; unit >= min && !spots; unit *= .95) spots = place(items, W, H, unit);
      if (spots) unit /= .95; else items = items.slice(0, -2);  // 가장 작게 해도 안 들어가면 적게 나온 말부터 뺍니다.
    }
    box.replaceChildren.apply(box, items.map(function (it, i) {
      const e = document.createElement('span');
      e.className = 'word ink-' + i % 6 + (it.stand ? ' is-stand' : '');
      e.textContent = it.word;
      e.style.left = 'calc(50% + ' + spots[i].x.toFixed(1) + 'px)';
      e.style.top = 'calc(50% + ' + spots[i].y.toFixed(1) + 'px)';
      e.style.fontSize = (it.s * unit).toFixed(1) + 'px';
      e.style.fontWeight = it.weight;
      e.style.setProperty('--i', i);
      return e;
    }));
  }

  window.Cloud = { draw: draw };
})();
