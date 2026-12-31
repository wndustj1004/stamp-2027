/* 쓴 말을 보고 비전 보드의 어느 칸에 넣을지 정합니다.
   생성형 AI를 부르지 않습니다. 아래 표에 적은 낱말을 찾아 점수를 더하고, 가장 높은 칸을 고릅니다.
   찾은 낱말이 없으면 '기타'입니다. 규칙을 바꾸려면 RULES만 고치면 됩니다. */
(function () {
  'use strict';

  // [점수, 찾을 말]
  const RULES = {
    once: [
      [3, /한\s?번만|한\s?번에|한\s?장으로|한\s?통으로/g],
      [3, /이미\s?(?:낸|냈|제출)|지난번에\s?낸|(?:또|다시)\s?(?:내야|내라|냈|내는|떼|뗐|제출|가져|입력|적|달라|요구)/g],
      [3, /같은\s?(?:서류|정보|내용|주소|질문|말)|똑같은|중복/g],
      [2, /(?:두|세|네|여러|몇)\s?번|매번|번번이|때마다|마다\s?(?:다시|또|새로)|한\s?번\s?낸|주고받|서류\s?없이|제출\s?없이/g]
    ],
    home: [
      [3, /집에서|비대면|온라인|인터넷으로|휴대폰으로|모바일로|방문\s?(?:없이|하지|안)/g],
      [3, /반차|연차|휴가|직접\s?(?:가|찾아|다니|방문|와)|받으러|찾아가|찾아오/g],
      [2, /방문|평일|걸려\s?(?:갔|서\s?갔)|다녀|줄을?\s?서|멀어|멀리|먼\s?곳|우편으로|문을?\s?닫/g]
    ],
    plain: [
      [3, /쉬운\s?말|쉽게|어려운\s?(?:말|안내|용어|단어)|용어|한자|무슨\s?(?:말|뜻)|뜻(?:을|이|인)|외국어|번역/g],
      [2, /모르겠|이해|못\s?알아|몰라서|헷갈|알아듣|알기\s?힘|구비서류|복잡/g],
      [1, /설명|안내문|어려/g]
    ],
    notify: [
      [3, /알림|알려|미리|문자(?:로|를|가|메시지)|카톡|통보|연락/g],
      [3, /마감|기한|놓쳤|놓치|결과(?:가|를|는)|언제|진행\s?상황|어디까지|빈자리/g],
      [1, /기다리|매일|들어가\s?봤/g]
    ],
    resume: [
      [4, /처음부터|처음으로|이어\s?(?:쓰|서)|임시\s?저장|자동\s?저장|사라졌|사라지|날아갔|날아가|지워졌|초기화/g],
      [3, /꺼졌|꺼지|튕|로그아웃|뒤로\s?가기|시간\s?초과|시간이\s?지나|쓰던|비어\s?있|새로\s?(?:썼|쓰|작성)|멈췄|멈춘/g]
    ]
  };
  const ORDER = ['once', 'home', 'plain', 'notify', 'resume'];

  function score(group, text, times) {
    let total = 0;
    const words = [];
    RULES[group].forEach(function (rule) {
      const found = text.match(rule[1]);
      if (!found) return;
      total += rule[0] * new Set(found).size * times;
      found.forEach(function (w) { if (words.indexOf(w) < 0) words.push(w); });
    });
    return { total: total, words: words };
  }

  /** 직접 쓴 도장 글(wish)은 두 배로 셉니다. 돌려주는 words는 근거가 된 낱말입니다. */
  function classify(text, wish) {
    let best = { group: 'etc', total: 0, words: [] };
    ORDER.forEach(function (g) {
      const a = score(g, String(wish || ''), 2);
      const b = score(g, String(text || ''), 1);
      const total = a.total + b.total;
      if (total > best.total) best = { group: g, total: total, words: a.words.concat(b.words.filter(function (w) { return a.words.indexOf(w) < 0; })) };
    });
    return best;
  }

  window.Classify = { classify: classify };
})();
