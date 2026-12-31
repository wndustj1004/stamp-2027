/* 도장 문구표와 가상 예시.
   첫 화면 견본, 작성 창, 미리보기, 쪽지, 저장 이미지가 모두 이 표를 씁니다. */
(function () {
  'use strict';

  // label: 작성 창 버튼 / help·example: 버튼을 눌렀을 때 보이는 말
  // lead + mark: 쪽지 아랫줄(일반 글자 + 도장) / filter: 목록에서 찾을 때 쓰는 묶음
  const STAMPS = {
    once: {
      label: '한 번만', filter: 'once',
      help: '이미 낸 서류를 또 내거나 같은 정보를 여러 번 쓸 때 골라요.',
      example: '예) 신청서마다 같은 주소를 적었어요.',
      lead: '같은 서류나 정보는', mark: ['한 번만']
    },
    home: {
      label: '집에서도', filter: 'home',
      help: '직접 찾아가지 않고 처리하고 싶을 때 골라요.',
      example: '예) 서류 한 장을 받으러 반차를 썼어요.',
      lead: '방문하지 않고', mark: ['집에서도']
    },
    plain: {
      label: '쉬운 말로', filter: 'plain',
      help: '안내에 적힌 말이 어려워서 뜻을 알기 힘들 때 골라요.',
      example: '예) ‘구비서류’가 뭔지 다시 물어봤어요.',
      lead: '어려운 안내는', mark: ['쉬운', '말로']
    },
    notify: {
      label: '먼저 알림', filter: 'notify',
      help: '마감일이 다가오거나 결과가 나왔을 때 바로 알고 싶다면 골라요.',
      example: '예) 결과가 나왔는지 매일 들어가 봤어요.',
      lead: '신청 소식은', mark: ['먼저', '알림']
    },
    resume: {
      label: '이어 쓰기', filter: 'resume',
      help: '입력한 내용이 사라져서 처음부터 다시 쓸 때 골라요.',
      example: '예) 본인 인증을 하고 돌아오니 신청서가 비어 있었어요.',
      lead: '쓰던 곳부터', mark: ['이어', '쓰기']
    },
    other: {
      label: '다른 바람', filter: 'etc',
      help: '다른 도장과 맞지 않을 때 골라요. 쓴 글만 그대로 보여 줘요.',
      example: '예) 기다리는 동안 잠깐 앉을 자리가 있었으면 좋겠어요.',
      lead: '', mark: ['새해', '소원']
    },
    // 도장에 새길 말을 직접 씁니다. 어느 칸에 넣을지는 classify.js가 정합니다.
    own: {
      label: '직접 쓰기', filter: 'etc',
      help: '바라는 점을 짧게 쓰면 그 말로 도장을 새겨요.',
      example: '예) 신청서 한 장으로 끝내기',
      lead: '새해엔', mark: []
    },
    // 아무 도장도 고르지 않은 쪽지. 작성 창에는 버튼으로 나오지 않습니다.
    none: { label: '', filter: 'etc', help: '', example: '', lead: '', mark: ['2027', '새해'] }
  };

  const PICKS = ['once', 'home', 'plain', 'notify', 'resume', 'own'];

  const FILTERS = [
    ['all', '전체'], ['once', '한 번만'], ['home', '집에서도'], ['plain', '쉬운 말로'],
    ['notify', '먼저 알림'], ['resume', '이어 쓰기'], ['etc', '기타']
  ];

  // 비전 보드의 여섯 칸. title: 큰 문장 / lines: 칸을 열었을 때 보이는 2027년의 모습
  const GROUPS = {
    once: { name: '한 번만', title: '한 번 낸 서류는 다시 내지 않아요',
      lines: ['등본 한 통으로 여러 신청이 끝나요.', '주소는 처음 한 번만 적어요.'] },
    home: { name: '집에서도', title: '집에서 신청하고 집에서 받아요',
      lines: ['서류 한 장 때문에 휴가를 쓰지 않아요.', '주소 바꾸기를 한 곳에서 끝내요.'] },
    plain: { name: '쉬운 말로', title: '한 번 읽으면 무엇을 낼지 알아요',
      lines: ['‘익일’ 대신 ‘다음 날’이라고 써요.', '내야 할 서류 이름을 하나씩 알려 줘요.'] },
    notify: { name: '먼저 알림', title: '마감 전에 먼저 연락이 와요',
      lines: ['결과가 나온 날 문자를 받아요.', '빈자리가 생기면 기다리던 사람에게 알려 줘요.'] },
    resume: { name: '이어 쓰기', title: '멈춘 곳부터 이어서 써요',
      lines: ['화면이 꺼져도 쓴 글이 남아 있어요.', '뒤로 가기를 눌러도 처음으로 돌아가지 않아요.'] },
    etc: { name: '기타', title: '이런 바람도 있어요',
      lines: ['기다리는 동안 앉을 자리가 있어요.', '글자를 키워도 화면 안에 들어와요.'] }
  };
  const GROUP_ORDER = ['once', 'home', 'plain', 'notify', 'resume', 'etc'];

  // 작성 창에서 먼저 고르는 행정 분야. starts: 누르면 입력칸에 들어가는 첫마디
  const AREAS = {
    cert: { name: '증명서·서류', eg: '등본, 가족관계증명서', q: '서류를 준비하면서 무엇이 불편했나요?',
      starts: ['등본을 떼려고 했는데', '증명서를 내라고 해서', '서류를 받으러 갔더니'] },
    money: { name: '지원금·복지', eg: '지원금, 장학금, 바우처', q: '지원금을 알아보거나 신청하면서 무엇이 불편했나요?',
      starts: ['지원금을 신청하다가', '신청 결과를 기다리는데', '내가 대상인지 알아보려고'] },
    move: { name: '이사·주소', eg: '전입신고, 확정일자', q: '이사하거나 주소를 바꾸면서 무엇이 불편했나요?',
      starts: ['전입신고를 하는데', '이사한 뒤 주소를 바꾸느라', '확정일자를 받으려고'] },
    tax: { name: '세금·요금', eg: '고지서, 과태료, 수도요금', q: '세금이나 요금을 내면서 무엇이 불편했나요?',
      starts: ['고지서를 읽다가', '요금을 내려고 했는데', '과태료 안내를 받고'] },
    book: { name: '예약·시설', eg: '체육관, 도서관, 보건소', q: '시설을 예약하거나 이용하면서 무엇이 불편했나요?',
      starts: ['체육관을 예약하려고', '예약이 열리는 날', '도서관에 갔더니'] },
    visit: { name: '창구·전화 상담', eg: '주민센터, 고객센터', q: '창구나 전화로 물어보면서 무엇이 불편했나요?',
      starts: ['주민센터에서 기다리다가', '전화로 물어봤는데', '창구에 갔더니'] },
    web: { name: '누리집·앱', eg: '로그인, 본인 인증, 파일 첨부', q: '누리집이나 앱을 쓰면서 무엇이 불편했나요?',
      starts: ['본인 인증을 하다가', '파일을 첨부하는데', '휴대폰으로 신청하다가'] },
    etc: { name: '그 밖의 일', eg: '위에 없는 일', q: '어떤 일이 불편했나요?',
      starts: ['관공서 일을 보다가', '안내문을 읽다가'] }
  };
  const AREA_ORDER = ['cert', 'money', 'move', 'tax', 'book', 'visit', 'web', 'etc'];

  // 종이색: 왼쪽 위에서 오른쪽 아래로 번지는 두 색. style.css의 .tone-*와 같습니다.
  const TONES = {
    yellow: ['#fdeea2', '#f8cd78'], pink: ['#f9d3c6', '#f1bcbb'],
    green: ['#e3e9bf', '#b5d3b4'], blue: ['#d3e6ee', '#a4cbe2']
  };
  const TONE_ORDER = ['yellow', 'pink', 'green', 'blue'];

  // 모두 지어낸 예시입니다. 1번은 첫 화면 견본으로도 쓰고, 목록에서는 뒤쪽에 둡니다.
  const EXAMPLES = [
    ['ex-02', 'plain', 'green', 'tax', '안내문에 ‘익일’ 대신 ‘다음 날’이라고 써 주면 좋겠어요.'],
    ['ex-03', 'home', 'blue', 'cert', '서류 한 장 받으러 가느라 오후 반차를 썼어요.'],
    ['ex-04', 'notify', 'pink', 'money', '신청 결과가 나왔는지 일주일 내내 들어가 봤어요.'],
    ['ex-05', 'resume', 'yellow', 'web', '신청서를 거의 다 썼는데 뒤로 가기를 누르니 처음으로 돌아갔어요.'],
    ['ex-06', 'other', 'green', 'visit', '주민센터에서 기다릴 때 앉을 자리가 부족했어요.'],
    ['ex-07', 'once', 'blue', 'money', '신청서 세 장에 똑같은 주소를 세 번 적었어요.'],
    ['ex-08', 'notify', 'pink', 'book', '체육관에 빈자리가 생기면 예약 대기자에게 알려 주세요.'],
    ['ex-09', 'plain', 'yellow', 'money', '‘증빙자료를 첨부하세요’라고만 쓰면 어떤 서류를 내야 할지 모르겠어요.'],
    ['ex-10', 'home', 'green', 'move', '이사하고 나서 주소를 바꾸러 여러 곳을 직접 다니기 힘들었어요.'],
    ['ex-01', 'once', 'yellow', 'cert', '지난달에 낸 등본을 이번 달에 또 떼어 냈어요.'],
    ['ex-11', 'resume', 'blue', 'web', '사진을 첨부하다가 화면이 꺼졌어요. 다시 열어 보니 쓴 글이 다 사라졌어요.'],
    ['ex-12', 'other', 'pink', 'web', '휴대폰에서 안내문을 확대하면 글자가 화면 밖으로 나가서 읽기 힘들어요.']
  ].map(function (r) {
    return { id: r[0], stamp: r[1], tone: r[2], area: r[3], text: r[4], wish: '', group: STAMPS[r[1]].filter, example: true };
  });

  // 쪽지 아랫줄에 찍을 말. 직접 쓴 도장은 길면 띄어쓰기에서 두 줄로 나눕니다.
  function resultOf(note) {
    const s = STAMPS[note.stamp];
    if (note.stamp !== 'own') return { lead: s.lead, mark: s.mark };
    const w = note.wish;
    if (Array.from(w).length <= 6) return { lead: s.lead, mark: [w] };
    // 가운데에 가까운 띄어쓰기를 고르되, '한 장', '안 가기'처럼 한 글자 낱말 뒤에서는 끊지 않습니다.
    let cut = -1;
    let best = Infinity;
    for (let i = 1; i < w.length - 1; i++) {
      if (w[i] !== ' ') continue;
      const far = Math.abs(i - w.length / 2) + (i === 1 || w[i - 2] === ' ' ? 4 : 0);
      if (far < best) { best = far; cut = i; }
    }
    if (cut > 0) return { lead: s.lead, mark: [w.slice(0, cut), w.slice(cut + 1)] };
    const all = Array.from(w);
    const half = Math.ceil(all.length / 2);
    return { lead: s.lead, mark: [all.slice(0, half).join(''), all.slice(half).join('')] };
  }

  window.DATA = {
    GROUPS: GROUPS, GROUP_ORDER: GROUP_ORDER, AREAS: AREAS, AREA_ORDER: AREA_ORDER, resultOf: resultOf,
    STAMPS: STAMPS, PICKS: PICKS, FILTERS: FILTERS,
    TONES: TONES, TONE_ORDER: TONE_ORDER, EXAMPLES: EXAMPLES, SAMPLE_ID: 'ex-01'
  };
})();
