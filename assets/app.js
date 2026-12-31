(function () {
  'use strict';

  const D = window.DATA;
  const Store = window.Store;
  const Check = window.Check;
  const $ = function (id) { return document.getElementById(id); };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const TEMP = '지금은 새로고침하면 쪽지가 사라질 수 있어요.';

  let filter = 'all';       // 비전 보드와 쪽지에 함께 쓰는 묶음
  let areaOnly = 'all';     // 쪽지에만 쓰는 행정 분야
  let mineOnly = false;
  let picked = '';          // 작성 창에서 고른 도장. 빈 값이면 고르지 않은 상태
  let area = '';            // 작성 창에서 고른 행정 분야
  let groupChosen = '';     // 자동으로 정한 칸을 직접 바꿨을 때만 값이 있음
  let hot = '';             // 방금 쪽지가 들어간 칸
  let lastNote = null;      // 완료 안내의 '쪽지 이미지 저장'이 가리키는 쪽지
  let lastPosted = 0;

  /* ---------- 만들기 도우미 ---------- */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function button(cls, text, onClick) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  // 쪽지 아랫줄: 일반 글자 + 도장
  function resultLine(note) {
    const s = D.resultOf(note);
    const p = el('p', 'result');
    if (s.lead) p.append(el('span', 'result-lead', s.lead), ' ');
    const mark = el('span', 'mark' + (s.mark.length === 1 ? ' mark-wide' : ''));
    s.mark.forEach(function (m, i) {
      if (i) mark.append(' ');
      mark.append(el('span', '', m));
    });
    p.append(mark);
    return p;
  }

  function paper(note, tag, label) {
    const card = el(tag, 'note tone-' + note.tone);
    if (label) card.append(el('p', 'note-label' + (note.example ? '' : ' is-mine'), label));
    const text = el('p', 'note-text', note.text);
    card.append(text, resultLine(note));
    return card;
  }

  /* 화면에 들어올 때 한 번만 움직입니다. 움직임을 줄인 기기에서는 처음부터 다 보입니다. */
  const watcher = 'IntersectionObserver' in window ? new IntersectionObserver(function (seen) {
    seen.forEach(function (s) {
      if (!s.isIntersecting) return;
      watcher.unobserve(s.target);
      s.target.classList.add('is-in');
      s.target.played = Date.now();
    });
  }, { rootMargin: '0px 0px -6% 0px' }) : null;
  function rise(node, order) {
    node.classList.add('rise');
    node.style.setProperty('--d', Math.min(order, 8) * 70 + 'ms');
    if (watcher) watcher.observe(node); else node.classList.add('is-in');
    return node;
  }
  function replay(node) {
    if (calm.matches || !node.classList.contains('is-in') || Date.now() - (node.played || 0) < 2600) return;
    node.played = Date.now();
    const svg = node.querySelector('.art svg');
    svg.replaceWith(svg.cloneNode(true));  // 그림을 새로 넣으면 움직임이 처음부터 다시 나옵니다.
  }

  /* ---------- 비전 보드 ---------- */
  const board = $('board');

  function art(group) {
    const box = el('div', 'art');
    box.innerHTML = window.SCENES[group];  // scenes.js에 적어 둔 그림만 넣습니다. 쓴 글은 넣지 않습니다.
    return box;
  }

  function wishList(notes, max) {
    const box = el('ul', 'wishes');
    notes.filter(function (n) { return n.stamp === 'own'; }).slice(0, max).forEach(function (n) {
      box.append(el('li', 'wish', n.wish));
    });
    return box.childElementCount ? box : null;
  }

  function drawBoard(all) {
    const by = {};
    D.GROUP_ORDER.forEach(function (g) { by[g] = all.filter(function (n) { return n.group === g; }); });
    board.classList.toggle('is-one', filter !== 'all');
    if (filter !== 'all') { board.replaceChildren(sceneCard(filter, by[filter])); return; }
    const order = D.GROUP_ORDER.slice().sort(function (a, b) {
      return by[b].length - by[a].length || D.GROUP_ORDER.indexOf(a) - D.GROUP_ORDER.indexOf(b);
    });
    board.replaceChildren.apply(board, order.map(function (g, i) { return tile(g, by[g], i); }));
  }

  function tile(g, notes, i) {
    const G = D.GROUPS[g];
    const t = rise(el('article', 'tile g-' + g), i);
    t.dataset.group = g;
    const h = el('h3', 'tile-title');
    const b = button('tile-btn', G.title, function () {
      setFilter(g);
      const next = $('sceneTitle');
      next.focus({ preventScroll: true });
      if (board.getBoundingClientRect().top < 0) goTo($('boardTitle'), next);
    });
    h.append(b);
    const body = el('div', 'tile-body');
    const count = el('p', 'tile-count');
    count.append(el('span', 'tile-name', G.name), ' ', el('span', 'tile-num', '쪽지 ' + notes.length + '장'));
    body.append(h, count);
    const wishes = wishList(notes, 2);
    if (wishes) body.append(wishes);
    if (hot === g) { t.classList.add('is-hot'); body.append(el('p', 'tile-new', '방금 붙였어요')); }
    t.append(art(g), body);
    t.addEventListener('pointerenter', function () { replay(t); });
    return t;
  }

  function sceneCard(g, notes) {
    const G = D.GROUPS[g];
    const c = rise(el('article', 'scene g-' + g), 0);
    const body = el('div', 'scene-body');
    const h = el('h3', 'scene-title', G.title);
    h.id = 'sceneTitle';
    h.tabIndex = -1;
    const list = el('ul', 'scene-lines');
    G.lines.forEach(function (l) { list.append(el('li', '', l)); });
    body.append(h, list);
    const wishes = wishList(notes, 6);
    if (wishes) body.append(el('p', 'scene-sub', '내가 새긴 바람'), wishes);
    const where = D.AREA_ORDER.map(function (a) {
      const n = notes.filter(function (x) { return x.area === a; }).length;
      return n ? D.AREAS[a].name + ' ' + n + '장' : '';
    }).filter(Boolean).join(', ');
    body.append(el('p', 'scene-from', where ? '이 칸에 모인 쪽지: ' + where : '아직 이 칸에 모인 쪽지가 없어요.'));
    body.append(button('line-btn', '전체 보드 보기', function () { setFilter('all'); $('filters').querySelector('button').focus(); }));
    c.append(art(g), body);
    c.addEventListener('pointerenter', function () { replay(c); });
    return c;
  }

  /* ---------- 자주 나온 말 ---------- */
  const cloud = $('cloud');
  let cloudWords = [];
  let cloudKey = '';

  function drawCloud(all) {
    const notes = all.filter(function (n) { return filter === 'all' || n.group === filter; });
    const words = window.Keywords.count(notes);
    const key = filter + '|' + words.map(function (w) { return w.word + w.n; }).join();
    if (key === cloudKey) return;  // 달라진 말이 없으면 그대로 둡니다.
    cloudKey = key;
    cloudWords = words;
    $('cloudDesc').textContent = (filter === 'all' ? '' : '‘' + filterName(filter) + '’ ') + '쪽지 ' + notes.length + '장에서 민원 키워드를 뽑았어요. 여러 쪽지에 나온 말일수록 크게 보여요.';
    cloud.setAttribute('aria-label', '자주 나온 말: ' + words.map(function (w) { return w.word + ' ' + w.n + '장'; }).join(', '));
    cloud.classList.toggle('is-few', words.length < 14);
    cloud.classList.remove('is-in');
    window.Cloud.draw(cloud, words);
    rise(cloud, 0);
  }

  /* ---------- 목록 ---------- */
  const list = $('notes');

  function card(note, likes, i) {
    const li = rise(paper(note, 'li', note.example ? '예시' : '내 쪽지'), i % 6);
    li.dataset.id = note.id;
    li.dataset.group = note.group;
    const tags = el('p', 'note-tags', D.AREAS[note.area].name);
    if (note.stamp === 'own' || note.stamp === 'none') tags.append(el('span', '', ' · ‘' + D.GROUPS[note.group].name + '’ 칸'));
    li.querySelector('.note-label').after(tags);
    li.tabIndex = -1;
    const textId = 't-' + note.id;
    li.querySelector('.note-text').id = textId;
    const row = el('div', 'note-actions');
    if (note.example) {
      const b = button('small-btn', '', function () { paint(Store.toggleEmpathy(note.id)); });
      const paint = function (on) {
        b.textContent = on ? '✓ 공감했어요' : '나도 공감';
        b.setAttribute('aria-pressed', String(on));
      };
      paint(!!likes[note.id]);
      row.append(b);
    } else {
      row.append(
        button('small-btn', '이미지 저장', function () { saveImage(note); }),
        button('small-btn', '삭제', function () { askDelete(note); })
      );
    }
    row.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-describedby', textId); });
    const foot = el('div', 'note-foot');
    foot.append(li.querySelector('.result'), row);
    li.append(foot);
    return li;
  }

  function render() {
    const mine = Store.loadNotes();
    const likes = Store.loadEmpathy();
    const pool = mineOnly ? mine : mine.concat(D.EXAMPLES);
    const shown = pool.filter(function (n) {
      return (filter === 'all' || n.group === filter) && (areaOnly === 'all' || n.area === areaOnly);
    });
    drawBoard(mine.concat(D.EXAMPLES));
    drawCloud(mine.concat(D.EXAMPLES));
    list.replaceChildren.apply(list, shown.map(function (n, i) { return card(n, likes, i); }));
    $('wallTitle').textContent = (mineOnly ? '내가 붙인 쪽지 ' : '붙인 쪽지 ') + shown.length + '장';
    $('areaFilter').value = areaOnly;
    list.hidden = shown.length === 0;

    const none = mineOnly && mine.length === 0;
    $('empty').hidden = shown.length > 0;
    $('emptyMsg').textContent = none ? '아직 쓴 쪽지가 없어요.' : '여기에 맞는 쪽지가 아직 없어요.';
    $('emptyBtn').textContent = none ? '첫 쪽지 쓰기' : '전체 보기';
    $('emptyBtn').onclick = none ? openComposer : function () {
      areaOnly = 'all';
      setFilter('all');
      $('filters').querySelector('button').focus();
    };

    $('mineBtn').textContent = mineOnly ? '전체 글 보기' : '내 글 보기';
    $('filters').querySelectorAll('button').forEach(function (b) {
      const on = b.dataset.filter === filter;
      b.setAttribute('aria-pressed', String(on));
      if (on) $('filters').scrollTo({ left: b.offsetLeft - 70, behavior: calm.matches ? 'auto' : 'smooth' });  // 좁은 화면에서는 옆으로 밀어 보여 줍니다.
    });
    arrange();
    return shown.length;
  }

  function setFilter(id) {
    filter = id;
    hideDone();
    const n = render();
    if (n) say(filterName(id) + ' 쪽지 ' + n + '장', true);
  }

  function filterName(id) { return D.FILTERS.find(function (f) { return f[0] === id; })[1]; }

  /* 등록순을 지키면서 빈칸 없이 놓습니다. 1열에서는 그냥 위에서 아래로 쌓입니다. */
  function arrange() {
    const cards = Array.from(list.children);
    const cols = getComputedStyle(list).gridTemplateColumns.split(' ').length;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    list.classList.toggle('is-packed', cols > 1);
    const sizes = cards.map(function (c) { return c.offsetHeight; });
    const used = new Array(cols).fill(1);
    cards.forEach(function (c, i) {
      if (cols === 1) { c.style.gridArea = ''; return; }
      const col = i % cols;
      const span = Math.ceil(sizes[i] + gap);
      c.style.gridArea = used[col] + ' / ' + (col + 1) + ' / span ' + span + ' / auto';
      used[col] += span;
    });
  }

  let lastWidth = 0;
  new ResizeObserver(function () {
    const w = list.clientWidth;
    if (w && w !== lastWidth) { lastWidth = w; arrange(); window.Cloud.draw(cloud, cloudWords); }
  }).observe(list);
  if (document.fonts) {
    document.fonts.ready.then(function () { arrange(); window.Cloud.draw(cloud, cloudWords); });
    document.fonts.addEventListener('loadingdone', arrange);
  }

  D.FILTERS.forEach(function (f) {
    const b = button('filter', f[1], function () { setFilter(f[0]); });
    b.dataset.filter = f[0];
    $('filters').append(b);
  });

  $('areaFilter').append(new Option('전체', 'all'));
  D.AREA_ORDER.forEach(function (a) { $('areaFilter').append(new Option(D.AREAS[a].name, a)); });
  $('areaFilter').addEventListener('change', function () {
    areaOnly = $('areaFilter').value;
    const n = render();
    say('쪽지 ' + n + '장', true);
  });

  $('mineBtn').addEventListener('click', function () {
    mineOnly = !mineOnly;
    filter = 'all';
    areaOnly = 'all';
    hideDone();
    render();
    goTo($('wallTitle'), $('wallTitle'));
  });

  function goTo(target, focusOn) {
    target.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    focusOn.focus({ preventScroll: true });
  }

  /* ---------- 작성 창 ---------- */
  const composer = $('composer');
  const input = $('noteInput');
  const wish = $('wishInput');

  D.AREA_ORDER.forEach(function (id, i) {
    const b = button('area', '', function () { chooseArea(id); });
    b.dataset.area = id;
    b.style.setProperty('--d', i * 35 + 'ms');
    b.append(el('span', 'area-name', D.AREAS[id].name), ' ', el('span', 'area-eg', D.AREAS[id].eg));
    $('areas').append(b);
  });
  const allStarts = D.AREA_ORDER.reduce(function (a, id) { return a.concat(D.AREAS[id].starts); }, []);

  function chooseArea(id) {
    if (allStarts.indexOf(input.value.trim()) >= 0) input.value = '';  // 다른 분야의 첫마디만 남아 있으면 비웁니다.
    area = id;
    const A = D.AREAS[id];
    $('areaName').textContent = A.name;
    $('noteQ').textContent = A.q;
    $('starts').replaceChildren.apply($('starts'), A.starts.map(function (s) {
      return button('start', s, function () {
        input.value = s + ' ';
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
        showError('');
        paintPreview();
      });
    }));
    showStep(true);
    input.focus();
  }

  function showStep(write) {
    $('stepArea').hidden = write;
    $('stepWrite').hidden = !write;
    composer.classList.toggle('is-write', write);
    composer.querySelector('.sheet-in').scrollTop = 0;
    if (write) { paintPicks(); paintPreview(); }
    $('areas').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.area === area)); });
  }
  $('areaBack').addEventListener('click', function () {
    showStep(false);
    $('areas').querySelector('[data-area="' + area + '"]').focus();
  });

  D.GROUP_ORDER.forEach(function (g) { $('groupPick').append(new Option(D.GROUPS[g].name, g)); });
  $('groupPick').addEventListener('change', function () { groupChosen = $('groupPick').value; paintAuto(); });

  /* 도장을 골랐으면 그 칸, 직접 쓰거나 고르지 않았으면 쓴 말로 자동 분류합니다. */
  function currentGroup() {
    if (picked && picked !== 'own') return { group: D.STAMPS[picked].filter, words: [] };
    const found = window.Classify.classify(input.value, picked === 'own' ? wish.value : '');
    return groupChosen ? { group: groupChosen, words: [] } : found;
  }

  function paintAuto() {
    const show = (!picked || picked === 'own') && (input.value.trim() || (picked && wish.value.trim()));
    $('autoBox').hidden = !show;
    if (!show) return;
    const r = currentGroup();
    $('groupPick').value = r.group;
    $('autoWhy').textContent = groupChosen ? '직접 고른 칸이에요.'
      : r.words.length ? '‘' + r.words.slice(0, 2).join('’, ‘') + '’' + tail(r.words.slice(0, 2).pop()) + ' 있어서 자동으로 골랐어요.'
      : '맞는 칸을 못 찾아 기타로 두었어요. 바꿀 수 있어요.';
  }
  // 받침이 있으면 '이', 없으면 '가'
  function tail(w) {
    const c = w.charCodeAt(w.length - 1) - 0xac00;
    return c >= 0 && c < 11172 && c % 28 ? '이' : '가';
  }

  wish.addEventListener('input', function () {
    if ($('wishErr').textContent) showWishError('');
    paintPreview();
  });
  function showWishError(msg) {
    $('wishErr').textContent = msg;
    if (msg) wish.setAttribute('aria-invalid', 'true'); else wish.removeAttribute('aria-invalid');
  }

  function nextTone() { return D.TONE_ORDER[Store.countWritten() % D.TONE_ORDER.length]; }

  D.PICKS.forEach(function (id) {
    const b = button('pick', '', function () {
      picked = picked === id ? '' : id;
      groupChosen = '';
      showWishError('');
      paintPicks();
      paintPreview();
      if (picked) {
        const m = $('previewNote').querySelector('.mark');
        if (m) m.classList.add('is-press');
      }
      if (picked === 'own') wish.focus();
    });
    b.dataset.stamp = id;
    b.append(el('span', 'pick-check', '✓'), el('span', 'pick-name', D.STAMPS[id].label));
    b.firstChild.setAttribute('aria-hidden', 'true');
    $('picks').append(b);
  });

  function paintPicks() {
    $('picks').querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.stamp === picked));
    });
    $('ownBox').hidden = picked !== 'own';
    const box = $('stampHelp');
    if (picked) {
      box.replaceChildren(el('p', '', D.STAMPS[picked].help), el('p', 'pick-example', D.STAMPS[picked].example));
    } else {
      box.replaceChildren(el('p', '', '가장 잘 맞는 도장 하나를 고르세요. 맞는 게 없으면 직접 쓰거나 그냥 붙여도 돼요.'));
    }
  }

  function paintPreview() {
    const text = input.value.trim();
    const typed = wish.value.trim();
    const own = picked === 'own' && typed;
    $('preview').classList.toggle('is-empty', !text);
    $('previewNote').replaceChildren(paper({
      text: text || '쓴 글이 여기에 보여요.', wish: Array.from(typed).slice(0, Check.WISH_MAX).join(''),
      stamp: own ? 'own' : picked && picked !== 'own' ? picked : 'none', tone: nextTone()
    }, 'div'));
    $('starts').hidden = !!text && allStarts.indexOf(text) < 0;
    paintAuto();
    $('count').textContent = String(Check.length(input.value));
  }

  function showError(msg) {
    $('inputErr').textContent = msg;
    if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }

  function paintSaveHelp() {
    $('saveHelp').textContent = Store.isWorking()
      ? '이 브라우저에만 저장돼요. 실제 민원으로 접수되지 않아요.'
      : TEMP + ' 실제 민원으로 접수되지 않아요.';
  }

  let opener = null;
  function openComposer() {
    opener = document.activeElement;
    paintSaveHelp();
    open(composer);
    showStep(!!area);  // 쓰던 글이 있으면 분야를 다시 묻지 않습니다.
    if (area) input.focus(); else $('areas').querySelector('button').focus();
  }

  // 줄바꿈은 빈칸으로 바꿉니다. 쪽지는 한 줄로 씁니다.
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.isComposing) e.preventDefault();
  });
  input.addEventListener('input', function (e) {
    if (!e.isComposing && /[\r\n]/.test(input.value)) {
      const at = input.selectionStart;
      input.value = input.value.replace(/\r\n|\r|\n/g, ' ');
      input.setSelectionRange(at, at);
    }
    if ($('inputErr').textContent) showError('');
    paintPreview();
  });

  $('writeBtn').addEventListener('click', openComposer);
  $('closeBtn').addEventListener('click', function () { composer.close(); });

  $('noteForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!area) return;
    const text = input.value.trim();
    const msg = Check.problem(text, Store.loadNotes(), allStarts) ||
      (Date.now() - lastPosted < 3000 ? '방금 쪽지를 붙였어요. 3초 뒤에 다시 눌러 주세요.' : '');
    showError(msg);
    if (msg) { input.focus(); input.scrollIntoView({ block: 'center' }); return; }
    const words = wish.value.trim().replace(/\s+/g, ' ');
    const wishMsg = picked === 'own' ? Check.wishProblem(words) : '';
    showWishError(wishMsg);
    if (wishMsg) { wish.focus(); wish.scrollIntoView({ block: 'center' }); return; }

    const first = Store.countWritten() === 0;
    const note = {
      id: 'my-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      text: text, stamp: picked || 'none', wish: picked === 'own' ? words : '',
      group: currentGroup().group, area: area, tone: nextTone(), at: Date.now()
    };
    const saved = Store.saveNote(note);
    lastPosted = Date.now();
    lastNote = note;

    input.value = '';
    wish.value = '';
    picked = '';
    area = '';
    groupChosen = '';
    filter = 'all';
    areaOnly = 'all';
    hot = note.group;
    mineOnly = false;
    opener = null;
    composer.close();
    render();

    $('doneMsg').textContent = first ? '새해 첫 도장을 찍었어요!' : '쪽지를 붙였어요.';
    $('doneWhere').textContent = '비전 보드의 ‘' + D.GROUPS[note.group].name + '’ 칸에 들어갔어요.';
    $('doneWarn').hidden = saved;
    $('doneWarn').textContent = saved ? '' : TEMP;
    $('done').hidden = false;
    say($('doneMsg').textContent + ' ' + $('doneWhere').textContent + (saved ? '' : ' ' + TEMP), true);

    list.firstElementChild.classList.add('is-new');
    slam(note);
    goTo($('done'), $('doneMsg'));
  });

  /* 붙이는 순간 화면 가운데에 도장이 한 번 찍힙니다. */
  function slam(note) {
    if (calm.matches) return;
    const box = $('slam');
    box.replaceChildren(resultLine(note).querySelector('.mark'));
    box.hidden = false;
    setTimeout(function () { box.hidden = true; box.replaceChildren(); }, 1150);
  }

  /* ---------- 완료 안내 ---------- */
  function hideDone() { $('done').hidden = true; hot = ''; }
  $('doneImage').addEventListener('click', function () { if (lastNote) saveImage(lastNote); });
  $('doneMore').addEventListener('click', openComposer);
  $('doneLink').addEventListener('click', async function () {
    const url = location.origin === 'null' || location.protocol === 'file:'
      ? location.href.split(/[?#]/)[0] : location.origin + location.pathname;
    say(await copy(url)
      ? '캠페인 주소를 복사했어요. 내 글은 링크에 포함되지 않아요.'
      : '주소를 복사하지 못했어요. 주소창에 있는 주소를 복사해 주세요.');
  });

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const back = document.activeElement;
      const t = el('textarea', 'sr');
      t.value = text;
      t.readOnly = true;
      document.body.append(t);
      t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      t.remove();
      if (back) back.focus({ preventScroll: true });
      return ok;
    }
  }

  async function saveImage(note) {
    try {
      const url = URL.createObjectURL(await window.NoteImage.toBlob(note));
      const a = el('a');
      a.href = url;
      a.download = '2027-새해-첫-도장.png';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
      say('쪽지 이미지를 만들었어요. 내려받은 파일을 확인해 주세요.');
    } catch (e) {
      say('이미지를 만들지 못했어요. 화면을 캡처해 주세요.');
    }
  }

  /* ---------- 삭제 ---------- */
  const ask = $('askDelete');
  let target = null;
  function askDelete(note) {
    target = note;
    opener = document.activeElement;
    $('askText').textContent = note.text;
    open(ask);
    $('askNo').focus();
  }
  $('askNo').addEventListener('click', function () { ask.close(); });
  $('askYes').addEventListener('click', function () {
    const saved = Store.deleteNote(target.id);
    if (lastNote && lastNote.id === target.id) { lastNote = null; hideDone(); }
    opener = null;
    ask.close();
    render();
    $('wallTitle').focus({ preventScroll: true });
    say(saved ? '쪽지를 지웠어요.' : '이 화면에서만 지웠어요. 새로고침하면 다시 보일 수 있어요.');
  });

  /* ---------- 창 공통: 초점 가두기, 배경 누르면 닫기, 원래 버튼으로 돌아가기 ---------- */
  function open(dialog) {
    const root = document.documentElement;
    if (!dialog.open) {
      root.style.paddingRight = (window.innerWidth - root.clientWidth) + 'px';  // 스크롤 막대가 사라질 때 화면이 밀리지 않게
      dialog.showModal();
    }
    root.classList.add('is-locked');
    fitViewport();
  }

  [composer, ask].forEach(function (dialog) {
    let downOnBackdrop = false;
    dialog.addEventListener('pointerdown', function (e) { downOnBackdrop = e.target === dialog; });
    dialog.addEventListener('click', function (e) {
      if (downOnBackdrop && e.target === dialog) dialog.close();
      downOnBackdrop = false;
    });
    dialog.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      const items = Array.from(dialog.querySelectorAll('button, textarea, input, select')).filter(function (x) { return x.offsetParent !== null; });
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    dialog.addEventListener('close', function () {
      document.documentElement.classList.remove('is-locked');
      document.documentElement.style.paddingRight = '';
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
      opener = null;
    });
  });

  // 휴대폰 키보드가 올라오면 보이는 높이에 맞춰 창을 줄입니다.
  function fitViewport() {
    const v = window.visualViewport;
    if (!v) return;
    document.documentElement.style.setProperty('--view-h', v.height + 'px');
    document.documentElement.style.setProperty('--view-top', v.offsetTop + 'px');
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitViewport);
    window.visualViewport.addEventListener('scroll', fitViewport);
  }

  /* ---------- 짧은 알림 ---------- */
  let toastTimer = 0;
  function say(msg, quiet) {
    const t = $('toast');
    t.classList.toggle('is-quiet', !!quiet);  // 화면에는 이미 보이는 내용이라 읽어 주기만 합니다.
    t.textContent = '';
    requestAnimationFrame(function () { t.textContent = msg; });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.textContent = ''; }, 6000);
  }

  // 다른 탭에서 쪽지를 쓰거나 지우면 목록을 맞춥니다.
  window.addEventListener('storage', function () { render(); });

  /* ---------- 시작 ---------- */
  const sample = D.EXAMPLES.find(function (n) { return n.id === D.SAMPLE_ID; });
  $('heroSample').append(paper(sample, 'div', '예시'));
  document.documentElement.classList.add('is-ready');
  render();
})();
