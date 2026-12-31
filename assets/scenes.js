/* 비전 보드 그림 여섯 장. 직접 그린 SVG입니다. 움직임은 style.css의 .sc-* 에 있습니다. */
(function () {
  'use strict';

  function grad(id, a, b, angle) {
    return '<linearGradient id="' + id + '" gradientTransform="rotate(' + (angle || 60) + ')"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
  }
  // 그림마다 같은 색 이름을 쓰되, id가 겹치지 않게 앞에 이름을 붙입니다.
  function scene(name, body) {
    const defs = '<defs>' +
      grad(name + 'P', '#fffaf0', '#f1dfba') + grad(name + 'R', '#e8663f', '#9c2817') +
      grad(name + 'S', '#ffe08a', '#ee7a3c', 90) + grad(name + 'B', '#5b93b5', '#24465f') +
      grad(name + 'G', '#8fbf95', '#33705c', 90) + grad(name + 'D', '#4b463d', '#211f1b') + '</defs>';
    return '<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">' +
      defs + body.replace(/\$([PRSBGD])/g, 'url(#' + name + '$1)') + '</svg>';
  }
  function lines(x, y, list, w) {
    return list.map(function (len, i) {
      return '<rect x="' + x + '" y="' + (y + i * (w || 15)) + '" width="' + len + '" height="5" rx="2.5" fill="#b8a47c"/>';
    }).join('');
  }

  window.SCENES = {
    // 흩어진 서류가 한 장으로 모이고 도장이 찍힙니다.
    once: scene('once',
      '<circle class="sc-sun" cx="246" cy="78" r="50" fill="$S"/>' +
      '<g class="sc-fan sc-fan-a"><rect x="98" y="46" width="112" height="190" rx="7" fill="#e4c98d"/></g>' +
      '<g class="sc-fan sc-fan-b"><rect x="104" y="40" width="112" height="190" rx="7" fill="#f0dcae"/></g>' +
      '<g><rect x="98" y="34" width="116" height="190" rx="7" fill="$P"/>' + lines(114, 54, [62, 84, 84, 50]) + '</g>' +
      '<g class="sc-seal"><circle cx="184" cy="146" r="32" fill="$R"/><path d="M169 147l11 11 20-23" fill="none" stroke="#fff3de" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>'),

    // 서류가 집 창문으로 날아 들어옵니다.
    home: scene('home',
      '<circle class="sc-sun" cx="78" cy="96" r="46" fill="$S"/>' +
      '<path d="M-700 210v-46c240-22 470 18 700-6 60-26 120-22 180-6s100 12 140-6c230-24 460 16 700-4v68z" fill="$G"/>' +
      '<path d="M170 92h108v84H170z" fill="$P"/><path d="M156 98l68-58 68 58z" fill="$R"/><path d="M252 44h16v34h-16z" fill="#9c2817"/>' +
      '<rect x="188" y="110" width="44" height="40" rx="3" fill="#ffd566"/><path d="M210 110v40M188 130h44" stroke="#f1dfba" stroke-width="4"/>' +
      '<path d="M246 122h20v54h-20z" fill="$B"/>' +
      '<g class="sc-fly"><g transform="translate(116 58) rotate(-14)"><rect width="42" height="54" rx="4" fill="$P"/>' + lines(8, 11, [26, 26, 16], 11) + '</g></g>'),

    // 어려운 말에 줄을 긋고 쉬운 말로 바꿉니다.
    plain: scene('plain',
      '<circle class="sc-sun" cx="276" cy="52" r="38" fill="$S"/>' +
      '<g transform="rotate(-4 110 70)"><rect x="36" y="42" width="138" height="54" rx="8" fill="#e6d3a6"/><text x="105" y="78" text-anchor="middle" font-size="25" font-weight="700" fill="#262520">구비서류</text>' +
      '<path class="sc-strike" pathLength="1" d="M50 72c30-8 74 6 110-4" fill="none" stroke="#b5371f" stroke-width="5" stroke-linecap="round"/></g>' +
      '<g class="sc-pop"><path d="M108 104h172a12 12 0 0 1 12 12v46a12 12 0 0 1-12 12H156l-22 20 2-20h-28a12 12 0 0 1-12-12v-46a12 12 0 0 1 12-12z" fill="$P"/><text x="194" y="150" text-anchor="middle" font-size="31" font-weight="700" fill="#262520">준비할 서류</text></g>'),

    // 마감 전에 휴대폰으로 알림이 내려옵니다.
    notify: scene('notify',
      '<circle class="sc-sun" cx="70" cy="84" r="44" fill="$S"/>' +
      '<rect x="112" y="26" width="112" height="190" rx="18" fill="$D"/><rect x="120" y="36" width="96" height="180" rx="10" fill="$B"/>' +
      '<g fill="#fff3de" opacity=".5"><rect x="132" y="126" width="72" height="8" rx="4"/><rect x="132" y="144" width="54" height="8" rx="4"/><rect x="132" y="162" width="64" height="8" rx="4"/></g>' +
      '<g class="sc-drop"><rect x="92" y="58" width="178" height="52" rx="12" fill="$P"/><circle cx="118" cy="84" r="13" fill="$R"/><path d="M118 77v8l5 4" fill="none" stroke="#fff3de" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="140" y="91" font-size="19" font-weight="700" fill="#262520">사흘 뒤 마감</text></g>'),

    // 끊긴 줄에서 다시 이어 씁니다.
    resume: scene('resume',
      '<circle class="sc-sun" cx="252" cy="60" r="42" fill="$S"/>' +
      '<g transform="rotate(-3 150 120)"><rect x="62" y="30" width="172" height="190" rx="8" fill="$P"/>' + lines(82, 54, [126, 104, 132], 22) +
      '<path d="M84 124h52" stroke="#b8a47c" stroke-width="6" stroke-linecap="round"/>' +
      '<path class="sc-write" pathLength="1" d="M146 124c12-14 16 12 28 0s14 10 26 0" fill="none" stroke="#b5371f" stroke-width="6" stroke-linecap="round"/>' +
      '<g class="sc-pen"><path d="M202 120l8-24 62-62 16 16-62 62z" fill="$B"/><path d="M202 120l8-24 16 16z" fill="#f1dfba"/><path d="M202 120l4-11 7 7z" fill="#262520"/></g></g>'),

    // 창구 앞에 앉을 자리가 있습니다.
    etc: scene('etc',
      '<circle class="sc-sun" cx="160" cy="78" r="54" fill="$S"/>' +
      '<rect x="-700" y="164" width="1720" height="46" fill="$G"/>' +
      '<g class="sc-seat"><path d="M52 92a10 10 0 0 1 20 0v38h-20z" fill="$R"/><rect x="48" y="126" width="68" height="14" rx="6" fill="$R"/><path d="M58 140v34M108 140v34" stroke="#3b372f" stroke-width="6"/></g>' +
      '<g class="sc-seat sc-seat-b"><path d="M130 92a10 10 0 0 1 20 0v38h-20z" fill="$B"/><rect x="126" y="126" width="68" height="14" rx="6" fill="$B"/><path d="M136 140v34M186 140v34" stroke="#3b372f" stroke-width="6"/></g>' +
      '<g class="sc-seat sc-seat-c"><path d="M208 92a10 10 0 0 1 20 0v38h-20z" fill="$R"/><rect x="204" y="126" width="68" height="14" rx="6" fill="$R"/><path d="M214 140v34M264 140v34" stroke="#3b372f" stroke-width="6"/></g>')
  };
})();
