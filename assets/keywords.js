/* 쪽지에서 민원의 주요 키워드를 뽑습니다. 생성형 AI를 부르지 않습니다.
   1) THINGS: 무엇에 관한 민원인지 (서류, 창구, 누리집에서 자주 쓰는 말)
   2) TROUBLES: 무엇이 불편했는지 (또 제출, 글 사라짐 등). 같은 뜻의 말은 하나로 모읍니다.
   3) 두 표에 없는 말은 '을/를/이/가/에서' 같은 조사가 붙은 두 글자 이상의 낱말만 뽑습니다. */
(function () {
  'use strict';

  // [보여 줄 말, 찾을 말]. 긴 말을 먼저 적습니다. 보여 줄 말이 비어 있으면 찾은 말을 그대로 씁니다.
  const THINGS = [
    ['', /(?:가족관계|졸업|재학|인감|납세|소득금액|건강보험)\s?증명서/g],
    ['', /전입신고|확정일자|출생신고|주민등록증|운전면허증?|여권|통장\s?사본|인감도장/g],
    ['본인 인증', /본인\s?인증|공동\s?인증서?|간편\s?인증|인증서|인증\s?번호|인증/g],
    ['주민센터', /주민\s?센터|행정\s?복지\s?센터|동사무소/g],
    ['신청 결과', /(?:신청|심사|처리|접수)\s?결과/g],
    ['증빙자료', /증빙\s?(?:자료|서류)?/g],
    ['구비서류', /구비\s?서류/g],
    ['파일 첨부', /(?:사진|파일|서류)[을를]?\s?(?:첨부|올리|업로드)|첨부|업로드/g],
    ['', /등본|초본|증명서|신청서|계약서|동의서|서류|서식|팩스|원본/g],
    ['', /지원금|장학금|바우처|보조금|수당|환급금?|연금|고지서|과태료|범칙금|수수료|수도요금|전기요금|세금/g],
    ['', /체육관|도서관|보건소|수영장|주차장|주차|화장실|구청|시청|우체국|고객센터|콜센터|민원실|창구|번호표|점심시간/g],
    ['', /안내문|설명서|공고문|비밀번호|로그인|로그아웃|회원가입|누리집|홈페이지|휴대폰|팝업|앱(?=[을를이은에\s])/g],
    ['빈자리', /빈\s?자리/g],
    ['예약', /예약/g],
    ['주소', /주소/g],
    ['이사', /이사(?=하|한|했|를|\s|$)/g]
  ];

  const TROUBLES = [
    ['또 제출', /(?:또|다시)\s?(?:떼|뗐|내야|내라|냈|내는|제출|가져)|이미\s?(?:낸|냈|제출)/g],
    ['같은 내용 반복', /똑같은|같은\s?(?:서류|내용|주소|정보|말|질문)|중복|(?:두|세|네|여러)\s?번\s?(?:적|쓰|썼|입력|냈)/g],
    ['처음부터 다시', /처음(?:으로|부터)|새로\s?(?:썼|쓰|작성)|초기화/g],
    ['쓴 글 사라짐', /사라졌|사라지|날아갔|날아가|지워졌/g],
    ['화면 꺼짐', /(?:화면|앱|창)?[이가]?\s?(?:꺼졌|꺼지|튕|멈췄|멈춰)/g],
    ['뒤로 가기', /뒤로\s?가기/g],
    ['직접 방문', /직접\s?(?:다니|가|찾|방문|오|와)|받으러|방문|찾아가|다녀/g],
    ['', /반차|연차|휴가/g],
    ['대기', /기다리|기다렸|기다린|기다릴|기다려|대기|줄을?\s?서/g],
    ['자리 부족', /(?:앉을\s?)?자리가\s?(?:부족|없|모자)/g],
    ['어려운 말', /익일|증빙|구비|용어|한자|무슨\s?(?:말|뜻)|모르겠|어려운|이해|못\s?알아|헷갈|복잡/g],
    ['글자 크기', /글자(?:가|를|\s)|글씨|확대|화면\s?밖/g],
    ['알림', /알려|알림|문자\s?(?:로|를|한)|연락|통보/g],
    ['마감', /마감|기한|놓쳤|놓치/g],
    ['진행 상황', /진행\s?상황|언제|어디까지/g],
    ['문 닫는 시간', /문[이을]?\s?닫|평일\s?낮|평일에만/g],
    ['오류', /오류|에러|먹통/g],
    ['온라인', /온라인|인터넷|비대면/g]
  ];

  const SKIP = ('사람 이것 그것 저것 무엇 뭔가 누군 어디 여기 거기 저기 우리 저희 자신 생각 경우 때문 정도 부분 다음 이번 지난 지난번 지난달 지난주 이번주 오늘 내일 어제 ' +
    '하나 모두 전부 서로 이유 방법 내용 문제 이야기 얘기 불편 처음 나중 중간 사이 동안 근처 이후 이전 대신 아침 저녁 오전 오후 주말 하루 일주일 한번 ' +
    '일일 번번 틈틈 꼼꼼 시간 분들 얼마 이곳 그곳 저곳 여러 모든 새해 도장 쪽지 행정 민원 회사 친구 부모님 아버지 어머니 엄마 아빠 할머니 할아버지 동생 아이 직원 직원분 담당자 다른 가지 자체 상황 필요 하기 되기 쓰기 보기 가기 오기').split(' ');

  function batchim(word) {
    const c = word.charCodeAt(word.length - 1) - 0xAC00;
    return c >= 0 && c < 11172 && c % 28 > 0;
  }

  // 조사가 붙은 낱말에서 조사를 떼어 냅니다. 받침과 조사가 맞지 않으면 낱말로 보지 않습니다.
  function noun(token) {
    const m = token.match(/^([가-힣]{2,8}?)(에서는|에서|에게|까지|을|를|이|가|에)$/);
    if (!m || SKIP.indexOf(m[1]) >= 0) return '';
    const end = batchim(m[1]);
    if ((m[2] === '을' || m[2] === '이') && !end) return '';
    if ((m[2] === '를' || m[2] === '가') && end) return '';
    if (m[2] === '가' && /[어아려러여해와워겨]$/.test(m[1])) return '';  // '들어가', '찾아가' 같은 움직임
    if (/[는은을던]$/.test(m[1])) return '';
    return m[1];
  }

  /** 쪽지 한 장의 키워드. trouble이면 불편한 점을 나타내는 말입니다. */
  function pick(text) {
    const out = [];
    const used = new Array(text.length).fill(false);
    const add = function (word, trouble) {
      if (!out.some(function (o) { return o.word === word; })) out.push({ word: word, trouble: trouble });
    };
    const scan = function (rules, trouble) {
      let left = text;
      rules.forEach(function (r) {
        left = left.replace(r[1], function (found) {
          const at = arguments[arguments.length - 2];
          for (let i = at; i < at + found.length; i++) used[i] = true;
          add(r[0] || found.replace(/\s/g, ' ').trim(), trouble);
          return '\u0000'.repeat(found.length);  // 한 번 찾은 자리는 다시 세지 않습니다.
        });
      });
    };
    scan(THINGS, false);
    scan(TROUBLES, true);
    const token = /[가-힣]+/g;
    let m;
    while ((m = token.exec(text))) {
      if (used.slice(m.index, m.index + m[0].length).some(Boolean)) continue;
      const n = noun(m[0]);
      if (n) add(n, false);
    }
    return out;
  }

  /** 쪽지 여러 장에서 뽑아, 나온 쪽지 수가 많은 순서로 돌려줍니다. */
  function count(notes) {
    const by = new Map();
    notes.forEach(function (n) {
      pick(n.text + (n.wish ? ' ' + n.wish : '')).forEach(function (k) {
        const w = by.get(k.word) || { word: k.word, trouble: k.trouble, n: 0 };
        w.n += 1;
        by.set(k.word, w);
      });
    });
    return Array.from(by.values()).sort(function (a, b) { return b.n - a.n || b.trouble - a.trouble; });
  }

  window.Keywords = { pick: pick, count: count };
})();
