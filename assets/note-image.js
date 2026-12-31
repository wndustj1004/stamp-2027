/* 내 쪽지를 1080×1080 PNG로 그립니다. 화면과 같은 글, 도장, 종이색을 씁니다. */
(function () {
  'use strict';

  const SIZE = 1080;
  const SANS = '"Noto Sans KR Web", "Noto Sans KR Web Rest", "Malgun Gothic", sans-serif';
  const SERIF = '"Noto Serif KR Stamp", "Noto Sans KR Web", serif';

  // 띄어쓰기에서 줄을 바꾸고, 한 줄보다 긴 낱말만 글자에서 끊습니다.
  function wrap(ctx, text, width) {
    const lines = [];
    let line = '';
    text.split(/\s+/).forEach(function (word) {
      const next = line ? line + ' ' + word : word;
      if (ctx.measureText(next).width <= width) { line = next; return; }
      if (line) lines.push(line);
      line = '';
      Array.from(word).forEach(function (ch) {
        if (line && ctx.measureText(line + ch).width > width) { lines.push(line); line = ch; } else { line += ch; }
      });
    });
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // texture.css에 적어 둔 무늬를 그림으로 불러옵니다.
  function texture(name) {
    const m = getComputedStyle(document.documentElement).getPropertyValue(name).match(/url\(["']?(data:[^"')]+)/);
    if (!m) return Promise.resolve(null);
    return new Promise(function (resolve) {
      const i = new Image();
      i.onload = function () { resolve(i); };
      i.onerror = function () { resolve(null); };
      i.src = m[1];
    });
  }

  function draw(note, grain, wear) {
    const D = window.DATA;
    const stamp = D.resultOf(note);
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    let ctx = c.getContext('2d');

    const sky = ctx.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, '#fdf7e6');
    sky.addColorStop(1, '#f7cfa2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SIZE, SIZE);

    ctx.save();
    ctx.translate(SIZE / 2, SIZE / 2);
    ctx.rotate(-0.9 * Math.PI / 180);
    ctx.shadowColor = 'rgba(81,72,40,0.2)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    const tone = ctx.createLinearGradient(-480, -480, 480, 480);
    tone.addColorStop(0, D.TONES[note.tone][0]);
    tone.addColorStop(1, D.TONES[note.tone][1]);
    ctx.fillStyle = tone;
    roundRect(ctx, -480, -480, 960, 960, 40);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    if (grain) {
      ctx.fillStyle = ctx.createPattern(grain, 'repeat');
      ctx.fill();
    }

    const left = -400;
    const width = 800;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#514828';
    ctx.font = '700 32px ' + SANS;
    ctx.fillText('2027 새해 첫 도장', left, -372);
    ctx.font = '400 28px ' + SANS;
    ctx.fillText('내가 바꾸고 싶은 행정 불편 한 줄', left, -328);

    // 본문이 정해진 높이 안에 들어올 때까지 글자를 줄입니다.
    const top = -262;
    const bottom = 168;
    let size = 76;
    let lines;
    do {
      ctx.font = '400 ' + size + 'px ' + SANS;
      lines = wrap(ctx, note.text, width);
      if (lines.length * size * 1.38 <= bottom - top) break;
      size -= 2;
    } while (size > 26);
    ctx.fillStyle = '#262520';
    lines.forEach(function (l, i) { ctx.fillText(l, left, top + size + i * size * 1.38); });

    // 아랫줄: 일반 글자 + 도장
    const mid = 312;
    let x = left;
    if (stamp.lead) {
      ctx.font = '700 46px ' + SANS;
      ctx.fillStyle = '#262520';
      ctx.fillText(stamp.lead, x, mid + 17);
      x += ctx.measureText(stamp.lead).width + 34;
    }
    const two = stamp.mark.length === 2;
    let fs = two ? 58 : 66;
    let tw;
    do {  // 직접 쓴 말이 길면 종이 안에 들어올 때까지 줄입니다.
      ctx.font = '900 ' + fs + 'px ' + SERIF;
      tw = Math.max.apply(null, stamp.mark.map(function (m) { return ctx.measureText(m).width; }));
      fs -= 2;
    } while (x + tw + 60 > -left && fs > 26);
    fs += 2;
    const w = tw + 44;
    const h = two ? 164 : 122;
    const page = ctx;
    const ink = document.createElement('canvas');  // 잉크가 덜 묻은 자리를 만들려고 도장만 따로 그립니다.
    ink.width = Math.ceil(w + 40);
    ink.height = Math.ceil(h + 40);
    ctx = ink.getContext('2d');
    ctx.font = '900 ' + fs + 'px ' + SERIF;
    ctx.translate(ink.width / 2, ink.height / 2);
    ctx.strokeStyle = ctx.fillStyle = '#8b2818';
    ctx.lineWidth = 7;
    roundRect(ctx, -w / 2, -h / 2, w, h, 9);
    ctx.stroke();
    ctx.textAlign = 'center';
    if (two) {
      ctx.fillText(stamp.mark[0], 0, -10);
      ctx.fillText(stamp.mark[1], 0, 54);
    } else {
      ctx.fillText(stamp.mark[0], 0, fs * 0.36);
    }
    if (wear) {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = ctx.createPattern(wear, 'repeat');
      ctx.fillRect(-ink.width, -ink.height, ink.width * 2, ink.height * 2);
    }
    page.translate(x + w / 2 + 6, mid);
    page.rotate(-6 * Math.PI / 180);
    page.drawImage(ink, -ink.width / 2, -ink.height / 2);
    page.restore();
    return c;
  }

  // 정해 둔 시간 안에 끝나지 않으면 기다리지 않고 넘어갑니다.
  function within(ms, promise, fallback) {
    return Promise.race([
      promise.catch(function () { return fallback; }),
      new Promise(function (resolve) { setTimeout(function () { resolve(fallback); }, ms); })
    ]);
  }

  // 글꼴을 먼저 불러온 뒤 그립니다. 끝나면 PNG(Blob)를 돌려줍니다.
  async function toBlob(note) {
    if (document.fonts && document.fonts.load) {
      const s = window.DATA.resultOf(note);
      const load = function (font, text) { return document.fonts.load(font, text); };
      // 글꼴을 못 불러오면 기기 글꼴로 그립니다.
      await within(4000, Promise.all([
        load('400 60px "Noto Sans KR Web"', note.text),
        load('700 60px "Noto Sans KR Web"', s.lead || '가'),
        load('400 60px "Noto Sans KR Web Rest"', note.text),
        load('900 60px "Noto Serif KR Stamp"', s.mark.join(''))
      ]));
    }
    const grain = await within(1500, texture('--grain'), null);
    const wear = await within(1500, texture('--wear'), null);
    // canvas.toBlob은 화면이 움직이는 동안 오래 미뤄질 수 있어 바로 끝나는 toDataURL을 씁니다.
    const data = atob(draw(note, grain, wear).toDataURL('image/png').split(',')[1]);
    const bytes = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
    return new Blob([bytes], { type: 'image/png' });
  }

  window.NoteImage = { toBlob: toBlob };
})();
