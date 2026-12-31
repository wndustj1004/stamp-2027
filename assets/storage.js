/* 쪽지 저장. 지금은 방문자의 브라우저(localStorage)에만 저장합니다.
   [실제 운영으로 바꿀 곳] 아래 loadNotes, saveNote, deleteNote, toggleEmpathy 안쪽만
   서버 요청으로 바꾸면 됩니다. 화면 코드(app.js)는 이 함수들만 부릅니다. */
(function () {
  'use strict';

  const NOTES = 'stamp2027_user_notes_v1';
  const LIKES = 'stamp2027_likes_v1';
  const COUNT = 'stamp2027_count_v1'; // 지금까지 붙인 쪽지 수. 종이 색 순서와 첫 쪽지 확인에 씁니다.

  const memory = {};      // 저장이 막힌 브라우저에서만 씁니다.
  let working = true;     // 마지막 저장이 브라우저에 남았는지

  function read(key, fallback) {
    if (key in memory) return memory[key];
    try {
      const raw = window.localStorage.getItem(key);
      const value = raw === null ? fallback : JSON.parse(raw);
      if (Array.isArray(fallback) !== Array.isArray(value) || value === null || typeof value !== typeof fallback) return fallback;
      return value;
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      delete memory[key];
      working = true;
    } catch (e) {
      memory[key] = value;
      working = false;
    }
    return working;
  }

  // 처음 열 때 한 번 저장해 보고 지웁니다.
  try {
    window.localStorage.setItem('stamp2027_test', '1');
    window.localStorage.removeItem('stamp2027_test');
  } catch (e) {
    working = false;
  }

  function has(table, key) { return typeof key === 'string' && Object.prototype.hasOwnProperty.call(table, key); }

  /* 예전에 쓴 쪽지에는 분야나 칸이 없습니다. 원문은 그대로 두고 빠진 값만 채워 보여 줍니다. */
  function normalize(n) {
    const D = window.DATA;
    const text = String(n.text);
    const wish = typeof n.wish === 'string' ? n.wish : '';
    let stamp = has(D.STAMPS, n.stamp) ? n.stamp : 'none';
    if (stamp === 'own' && !wish) stamp = 'none';
    const auto = stamp === 'own' || stamp === 'none';
    return {
      id: String(n.id), text: text, wish: wish, stamp: stamp, at: n.at,
      group: !auto ? D.STAMPS[stamp].filter : has(D.GROUPS, n.group) ? n.group : window.Classify.classify(text, wish).group,
      area: has(D.AREAS, n.area) ? n.area : 'etc',
      tone: has(D.TONES, n.tone) ? n.tone : 'yellow',
      example: false
    };
  }

  function rawNotes() {
    return read(NOTES, []).filter(function (n) { return n && n.id && typeof n.text === 'string'; });
  }

  window.Store = {
    isWorking: function () { return working; },

    /** 내 쪽지 목록. 최근에 쓴 것이 앞에 옵니다. */
    loadNotes: function () { return rawNotes().map(normalize); },

    countWritten: function () { return Math.max(read(COUNT, 0), rawNotes().length); },

    /** 맨 앞에 더합니다. 브라우저에 저장되면 true, 이 화면에만 남으면 false. */
    saveNote: function (note) {
      const count = this.countWritten() + 1;
      const saved = write(NOTES, [note].concat(rawNotes()));
      write(COUNT, count);
      working = saved;
      return saved;
    },

    deleteNote: function (id) {
      return write(NOTES, rawNotes().filter(function (n) { return String(n.id) !== id; }));
    },

    loadEmpathy: function () { return read(LIKES, {}); },

    /** 예시 쪽지의 공감을 켜거나 끕니다. 바뀐 상태를 돌려줍니다. */
    toggleEmpathy: function (id) {
      const likes = Object.assign({}, read(LIKES, {}));
      if (likes[id]) delete likes[id]; else likes[id] = true;
      write(LIKES, likes);
      return !!likes[id];
    }
  };
})();
