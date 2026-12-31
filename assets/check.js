/* 등록 전 검사. 정해 둔 모양만 찾아내므로 모든 개인정보를 걸러 내지는 못합니다. */
(function () {
  'use strict';

  const MIN = 5;
  const MAX = 80;
  const WISH_MAX = 16;

  const PRIVATE = [
    /(?:^|\D)(?:0|\+?82[\s.\-]*0?)1[016789][\s.\-·)]*\d{3,4}[\s.\-·]*\d{4}(?!\d)/,   // 휴대전화
    /(?:^|\D)0(?:2|[3-6]\d|70|80|50\d)[\s.\-·)]*\d{3,4}[\s.\-·]*\d{4}(?!\d)/,           // 일반전화
    /\d{6}[\s\-]*[1-8]\d{6}/,                                                           // 주민등록번호·외국인등록번호
    /[^\s@<>()]+\s?@\s?[^\s@<>()]+\.[a-z]{2,}/i,                                        // 이메일
    /\d{10,}/,                                                                          // 계좌·카드 번호처럼 긴 숫자
    /\d{2,6}-\d{2,6}-\d{4,}/
  ];

  // '다시 발급', '질병 신고'처럼 욕설이 아닌 말은 먼저 빼고 봅니다.
  const SAFE = /시\s*발(?=급|송|행|표|권|생|신|견|점|역|달|매|전|령|효|족|부|간|주|차|언|동|굴|명)|병\s*신(?=고|청|규|분|속|체)|새끼\s?(?=손|발|줄)/g;
  const SWEAR = /[시씨씹쉬][.,*!~_\-\d]{0,2}[발팔]|씨빨|씨바알|씹새|ㅅㅂ|ㅆㅂ|병[.*]?신|ㅂㅅ|ㅄ|지[.*]?랄|ㅈㄹ|[좆좃]|존나|개\s?새끼|[이저그]\s?새끼|새끼[야들]|미친\s?(?:놈|년|새끼)|개\s?같은\s?(?:놈|년)|엿\s?먹|썅|느금|fuck|shit|bitch/i;

  function length(text) { return Array.from(text.trim()).length; }

  // 개인정보나 욕설로 보이면 안내 문구를, 아니면 빈 문자열을 돌려줍니다.
  function unsafe(t) {
    const flat = t.normalize('NFKC');
    if (PRIVATE.some(function (re) { return re.test(flat); })) {
      return '전화번호나 이메일 등 개인정보로 보이는 내용이 있어요. 해당 부분을 지우고 다시 붙여 주세요.';
    }
    return SWEAR.test(flat.replace(SAFE, ' ')) ? '욕설이 포함돼 있어요. 그 부분을 바꿔 주세요.' : '';
  }

  function wishProblem(wish) {
    const n = length(wish);
    if (n < 2) return '도장에 새길 말을 2자 이상 적어 주세요.';
    if (n > WISH_MAX) return '도장에는 ' + WISH_MAX + '자까지 새길 수 있어요.';
    return unsafe(wish.trim());
  }

  function problem(text, mine, starts) {
    const t = text.trim();
    const n = length(t);
    if (n < MIN) return '불편했던 일을 5자 이상 적어 주세요.';
    if (n > MAX) return '80자 이내로 줄여 주세요.';
    if (starts && starts.indexOf(t) >= 0) return '뒤에 어떤 일이 있었는지 이어서 적어 주세요.';
    const bad = unsafe(t);
    if (bad) return bad;
    if (mine.some(function (m) { return m.text === t; })) return '같은 내용으로 이미 붙인 쪽지가 있어요.';
    return '';
  }

  window.Check = { MAX: MAX, WISH_MAX: WISH_MAX, wishProblem: wishProblem, length: length, problem: problem };
})();
