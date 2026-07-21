/* ===================================================================
   📚 주한이 공부 관리 앱 - 초기 데이터 (엑셀 추출)
   =================================================================== */

const STUDENT = {
  name: "주한이",
  grade: "고등학교 1학년",
  school: "신한고등학교",
  semester: "2학기"
};

const SUBJECTS = [
  { id: "math",    name: "공통수학Ⅱ",  emoji: "📚", color: "#6C9FFF", colorDark: "#3A6FD8", gradient: "linear-gradient(135deg, #6C9FFF, #3A6FD8)", nudge: "해설지 밀봉 + 연습장 반접기 (수식 끝장 복습)" },
  { id: "english", name: "공통영어Ⅱ",  emoji: "🏠", color: "#5BE0A8", colorDark: "#2EAD7A", gradient: "linear-gradient(135deg, #5BE0A8, #2EAD7A)", nudge: "타이머 2분 세팅 + 지문당 한 줄 요약 (소재/주제어)" },
  { id: "korean",  name: "공통국어Ⅱ",  emoji: "📕", color: "#C77DFF", colorDark: "#9B4DCA", gradient: "linear-gradient(135deg, #C77DFF, #9B4DCA)", nudge: "지문 한 줄 원리 요약 + 3단계 논리 노트 작성" },
  { id: "science", name: "통합과학Ⅱ",  emoji: "💪", color: "#FFD66B", colorDark: "#E0AD00", gradient: "linear-gradient(135deg, #FFD66B, #E0AD00)", nudge: "오류 문항 자력 완출 + 그래프 변수 기호 도해" },
  { id: "social",  name: "통합사회Ⅱ",  emoji: "🌏", color: "#FF9F6C", colorDark: "#D97030", gradient: "linear-gradient(135deg, #FF9F6C, #D97030)", nudge: "교과서 본문 끊어 읽기(/) + 5지선다 오류 고치기" },
  { id: "history", name: "한국사",      emoji: "🏛️", color: "#FF6B8A", colorDark: "#D63B5E", gradient: "linear-gradient(135deg, #FF6B8A, #D63B5E)", nudge: "이동 완료 후 5분 전 착석 및 스톱워치 대기" },
  { id: "chinese", name: "중국어",      emoji: "🚨", color: "#FF8ED4", colorDark: "#D45CA3", gradient: "linear-gradient(135deg, #FF8ED4, #D45CA3)", nudge: "핵심 어법 마킹 + 조건 기호 누락 차단" }
];

// 과목별 일일 체크리스트 항목 템플릿
const DAILY_ITEMS_TEMPLATE = {
  math: [
    { key: "problems",  label: "문항 풀이",  unit: "문항", icon: "📝", defaultTarget: 30 },
    { key: "review",    label: "오답 복습",  unit: "회",   icon: "🔍", defaultTarget: 1 },
    { key: "concept",   label: "개념 정독",  unit: "쪽",   icon: "📖", defaultTarget: 20 }
  ],
  english: [
    { key: "vocab",     label: "단어 암기",  unit: "개",   icon: "📝", defaultTarget: 20 },
    { key: "reading",   label: "독해 지문",  unit: "지문", icon: "📖", defaultTarget: 4 },
    { key: "transform", label: "변형문제",   unit: "문항", icon: "✍️", defaultTarget: 10 },
    { key: "textbook",  label: "본문 분석",  unit: "과",   icon: "📚", defaultTarget: 1 }
  ],
  korean: [
    { key: "literature", label: "문학 작품",  unit: "작품", icon: "📖", defaultTarget: 1 },
    { key: "grammar",    label: "문법 학습",  unit: "챕터", icon: "📝", defaultTarget: 1 },
    { key: "nonfiction", label: "비문학 지문", unit: "지문", icon: "📚", defaultTarget: 2 }
  ],
  science: [
    { key: "concept",  label: "개념 정독",  unit: "쪽",   icon: "📖", defaultTarget: 10 },
    { key: "inquiry",  label: "탐구 분석",  unit: "개",   icon: "🔬", defaultTarget: 1 },
    { key: "problems", label: "문제 풀이",  unit: "문항", icon: "📝", defaultTarget: 15 }
  ],
  social: [
    { key: "reading",  label: "교재 분석",  unit: "쪽",   icon: "📖", defaultTarget: 8 },
    { key: "summary",  label: "개념 정리",  unit: "개",   icon: "📝", defaultTarget: 1 },
    { key: "data",     label: "자료 분석",  unit: "개",   icon: "📊", defaultTarget: 1 },
    { key: "problems", label: "문제 풀이",  unit: "문항", icon: "✍️", defaultTarget: 10 }
  ],
  history: [
    { key: "reading",  label: "시대 정독",    unit: "쪽",   icon: "📖", defaultTarget: 10 },
    { key: "events",   label: "핵심사건 정리", unit: "개",   icon: "📝", defaultTarget: 1 },
    { key: "memorize", label: "암기 인출",    unit: "회",   icon: "🧠", defaultTarget: 1 },
    { key: "problems", label: "사료문제",     unit: "문항", icon: "✍️", defaultTarget: 10 }
  ],
  chinese: [
    { key: "text",     label: "본문 암기",  unit: "과",   icon: "📖", defaultTarget: 1 },
    { key: "vocab",    label: "어휘 암기",  unit: "개",   icon: "📝", defaultTarget: 5 },
    { key: "express",  label: "표현 암기",  unit: "개",   icon: "💬", defaultTarget: 2 },
    { key: "reading",  label: "성조 낭독",  unit: "회",   icon: "🗣️", defaultTarget: 2 }
  ]
};

// 월간 목표 (엑셀 기반, 수정 가능)
const DEFAULT_MONTHLY_GOALS = {
  "2026-07": {
    math:    { label: "마플(Ⅰ.도형/200문항) · 올림(0단원/0문항) · 블랙(0단원/0문항) · 오답(2회)", targets: { problems: 200, review: 2, concept: 150 } },
    english: { label: "영어(1과/본문분석) · 어휘(DAY 1~6/예문암기) · 독해(24지문/분석) · 변형문제(40문항)", targets: { vocab: 120, reading: 24, transform: 40, textbook: 1 } },
    korean:  { label: "국어(2학기 1단원) · 문학(2작품) · 문법(1챕터) · 비문학(0지문)", targets: { literature: 2, grammar: 1, nonfiction: 0 } },
    science: { label: "과학(Ⅰ.물질/개념정독) · 완자(Ⅰ.물질/개념정독) · 탐구(2개/분석) · 문제풀이(60문항)", targets: { concept: 80, inquiry: 2, problems: 60 } },
    social:  { label: "사회(2학기 통계기초/15쪽) · 개념(통계기초/1개) · 자료(4개/풀이) · 문제풀이(50문항)", targets: { reading: 15, summary: 1, data: 4, problems: 50 } },
    history: { label: "시대(일제 1910년대/20쪽) · 핵심사건(1910년대/1개) · 암기량(1910년대/1회) · 사료문제(40문항)", targets: { reading: 20, events: 1, memorize: 1, problems: 40 } },
    chinese: { label: "본문(2학기 1과/암기) · 어휘(20개) · 표현(5개) · 성조낭독(8회)", targets: { text: 1, vocab: 20, express: 5, reading: 8 } }
  },
  "2026-08": {
    math:    { label: "마플(Ⅰ.도형의 방정식~Ⅱ.함수/유형 200문항) · 올림(고난도 유형/100문항) · 오답(총 7회)", targets: { problems: 300, review: 7, concept: 200 } },
    english: { label: "영어(2과/본문 구문분석) · 어휘(DAY 7~10/예문 구조분석) · 독해(빈칸추론/36지문) · 변형문제(50문항)", targets: { vocab: 160, reading: 36, transform: 50, textbook: 1 } },
    korean:  { label: "국어(중간고사 범위 문학 단원) · 문학(운문·산문/6작품) · 문법(중세국어/2챕터) · 비문학(12지문)", targets: { literature: 6, grammar: 2, nonfiction: 12 } },
    science: { label: "과학(Ⅰ.물질과 에너지 화학결합/인강 6강) · 완자(30쪽 정독) · 탐구(4개 도해분석) · 문제풀이(120문항)", targets: { concept: 120, inquiry: 4, problems: 120 } },
    social:  { label: "사회(통계 및 도표 분석/25쪽) · 개념(요약노트 2개) · 자료(6개 정밀분석) · 문제풀이(90문항)", targets: { reading: 25, summary: 2, data: 6, problems: 90 } },
    history: { label: "시대(일제 1920~1930년대/40쪽) · 핵심사건(연표 2개) · 암기량(백지인출 3회) · 사료문제(60문항)", targets: { reading: 40, events: 2, memorize: 3, problems: 60 } },
    chinese: { label: "본문(2~3과/통암기) · 어휘(30개) · 표현(10개) · 성조낭독(10회)", targets: { text: 2, vocab: 30, express: 10, reading: 10 } }
  },
  "2026-09": {
    math:    { label: "마플(Ⅱ.함수 전 단원/200문항) · 블랙(Ⅱ.함수 고난도/150문항) · 오답(총 7회)", targets: { problems: 350, review: 7, concept: 200 } },
    english: { label: "영어(3,4과/정밀 구문분석) · 어휘(DAY 1~12/완전 암기) · 독해(24지문 정밀분석) · 변형문제(120문항)", targets: { vocab: 200, reading: 24, transform: 120, textbook: 2 } },
    korean:  { label: "국어(중간고사 범위 전체) · 문학(3작품 주석 통암기) · 문법(중세국어/2챕터) · 비문학(4지문 구조분석)", targets: { literature: 3, grammar: 2, nonfiction: 4 } },
    science: { label: "과학(Ⅱ.시스템과 상호작용/40쪽) · 완자(역학중력 개념마감) · 탐구(8개 정밀분석) · 문제풀이(100문항)", targets: { concept: 150, inquiry: 8, problems: 100 } },
    social:  { label: "사회(Ⅴ.문화~Ⅵ.환경/35쪽) · 개념(요약노트 2개) · 자료(4개 도표분석) · 문제풀이(80문항)", targets: { reading: 35, summary: 2, data: 4, problems: 80 } },
    history: { label: "시대(근대 개항기~아관파천/30쪽) · 핵심사건(연표 2개) · 암기량(백지인출 2회) · 사료문제(60문항)", targets: { reading: 30, events: 2, memorize: 2, problems: 60 } },
    chinese: { label: "본문(4,5과/통암기) · 어휘(40개) · 표현(12개) · 성조낭독(12회)", targets: { text: 2, vocab: 40, express: 12, reading: 12 } }
  },
  "2026-10": {
    math:    { label: "중간고사 대비 총정리 · 기출족보 완풀 · 오답 최종 복습", targets: { problems: 400, review: 10, concept: 100 } },
    english: { label: "중간고사 범위 총정리 · 변형문제 집중 · 조건영작 훈련", targets: { vocab: 200, reading: 20, transform: 150, textbook: 4 } },
    korean:  { label: "중간고사 총정리 · 문학 통암기 · 문법 완출 · 비문학 마감", targets: { literature: 6, grammar: 3, nonfiction: 8 } },
    science: { label: "중간고사 대비 · 유인물 그래프 도해 · 기출 완풀", targets: { concept: 100, inquiry: 6, problems: 150 } },
    social:  { label: "중간고사 대비 · 교과서 도표 백지인출 · 기출 완풀", targets: { reading: 30, summary: 3, data: 6, problems: 100 } },
    history: { label: "중간고사 대비 · 사료 역설명 · 기출 완풀", targets: { reading: 30, events: 3, memorize: 4, problems: 80 } },
    chinese: { label: "중간고사 대비 · 본문 통암기 · 성조 최종 체크", targets: { text: 3, vocab: 50, express: 15, reading: 15 } }
  }
};

// 교재 정보 (엑셀 기반, 읽기 전용)
const TEXTBOOKS = {
  math: {
    main: { name: "마플시너지 공통수학Ⅱ", type: "주교재 (개념/심화)" },
    sub: { name: "EBS 올림포스 수학(하)", type: "보조교재 (유형/변형)" },
    exam: { name: "공통수학2 블랙라벨 + 신한고 기출", type: "시험 직전 실전 교재" },
    note: "🚨 미적분(개념원리/쎈 P56, P21) 완전 밀봉(스톱)\n• 학교 부교재인 올림포스는 내신용으로 유지"
  },
  english: {
    main: { name: "미래엔 고등 영어Ⅱ 자습서", type: "주교재 (개념/심화)" },
    sub: { name: "자이스토리 고1 독해", type: "보조교재 (유형/변형)" },
    exam: { name: "학원 자체 변형/조건 영작지", type: "시험 직전 실전 교재" },
    note: "🚨 출처 불명 문법 프린트물 즉시 폐기(버림)\n• 능률보카(P86) 무지성 80개 암기 스톱, 예문 중심 전환"
  },
  korean: {
    main: { name: "미래엔 고등 국어 자습서", type: "주교재 (개념/심화)" },
    sub: { name: "떠먹는 국어문법", type: "보조교재 (유형/변형)" },
    exam: { name: "자이스토리 고1 문학", type: "시험 직전 실전 교재" },
    note: "🚨 마더텅 비문학 즉시 무기한 보류(스톱)\n• 미래엔 자습서(신형철 저, P79 연계) 주교재 고정"
  },
  science: {
    main: { name: "비상교육 통합과학 자습서", type: "주교재 (개념/심화)" },
    sub: { name: "완자 기출픽 고1 과학", type: "보조교재 (유형/변형)" },
    exam: { name: "신한고 과학 기출 오답 변형지", type: "시험 직전 실전 교재" },
    note: "🚨 하이탑 통합과학(1학기 종료 완료) 영구 퇴출(스톱)\n• 완자는 복습용 홀딩, 비상교육(심규철 저) 교체"
  },
  social: {
    main: { name: "미래엔 통합사회 자습서", type: "주교재 (개념/심화)" },
    sub: { name: "완자 기출픽 통합사회", type: "보조교재 (유형/변형)" },
    exam: { name: "학교 심화 프린트 단권화 노트", type: "시험 직전 실전 교재" },
    note: "🟩 기존 완자 기출픽 라인업 100% 독학 유지\n• 미래엔(정창우 저) 자습서 추가 매칭 완료"
  },
  history: {
    main: { name: "미래엔 한국사 자습서", type: "주교재 (개념/심화)" },
    sub: { name: "완자 기출픽 고등 한국사", type: "보조교재 (유형/변형)" },
    exam: { name: "나만의 A4 백지 인출 노트", type: "시험 직전 실전 교재" },
    note: "🟩 기존 미래엔(강선호 저) 자습서 독학 유지\n• 기출픽 보조교재 매칭 후 주말 백지 인출 가동"
  },
  chinese: {
    main: { name: "미래엔 중국어 교과서 및 자습서", type: "주교재 (개념/심화)" },
    sub: { name: "미지정 (부재)", type: "보조교재 (유형/변형)" },
    exam: { name: "지필평가 직전 성조 낭독집", type: "시험 직전 실전 교재" },
    note: "🟩 시중 중국어 문제집 구매 절대 금지 (독학 고정)\n• 미래엔(신정희 저) 교과서 기준 매일 10분 루틴"
  }
};

// 시험 일정
const EXAM_SCHEDULE = [
  { id: "mid2", name: "2학기 중간고사", startDate: "2026-10-01", endDate: "2026-10-03", type: "midterm" },
  { id: "final2", name: "2학기 기말고사", startDate: "2026-12-01", endDate: "2026-12-03", type: "final" }
];

// 주요 일정 (캘린더 이벤트 - 기본 학사일정)
const CALENDAR_EVENTS = [
  { id: 'ev_0324', date: "2026-03-24", label: "📝 전국연합학력평가 (1~3학년)", type: "exam" },
  { id: 'ev_0428', date: "2026-04-28", label: "🎯 1학기 중간고사 시작 (예정)", type: "exam" },
  { id: 'ev_0604', date: "2026-06-04", label: "📝 대수능모의평가 / 학력평가", type: "exam" },
  { id: 'ev_0701', date: "2026-07-01", label: "🎯 1학기 기말고사 시작 (예정)", type: "exam" },
  { id: 'ev_0717', date: "2026-07-17", label: "🌴 1학기 여름방학식", type: "school" },
  { id: 'ev_0818', date: "2026-08-18", label: "🏫 2학기 개학일", type: "school" },
  { id: 'ev_0902', date: "2026-09-02", label: "📝 대수능모의평가 / 학력평가", type: "exam" },
  { id: 'ev_1013', date: "2026-10-13", label: "🎯 2학기 중간고사 시작 (예정)", type: "exam" },
  { id: 'ev_1112', date: "2026-11-12", label: "🚨 2027학년도 대학수학능력시험", type: "exam" },
  { id: 'ev_1210', date: "2026-12-10", label: "🎯 2학기 기말고사 시작 (예정)", type: "exam" }
];

// 과목별 분석 데이터 (엑셀 기반, 읽기 전용)
const ANALYSIS_DATA = {
  overview: {
    currentLevel: "전교 기준 중상위권 (상위 12~15%)",
    internalGrade: "내신 등급 중상위권 (2등급 중반~3등급 초반 정체)",
    keyIssue: "학습의 '방식과 결'이 주한이 내신과 연결되는 상태에서, 오래 걸리는 '다듬질 연마'와 '실전 이미지 연마'으로 체질만 개선하면 성적이 원목적으로 상승할 여력이 충분합니다."
  },
  subjects: {
    math: {
      currentGrade: "3.5등급",
      expectedGrade: "2등급",
      strength: "수학에 흥미와 탐구정신을 지속 보유, 중·상위 수준의 집중적 다듬질 유지",
      weakness: "계산 실수와 고난도 문항에서 실전 이미지 연마 부족, 미적분 수준 초기 개념 정착 불안",
      status: "중상위권 정체",
      prescription: "실행 속도보다 균형 감각과 심화 이해의 조건 분석을 강화하는 직접적 학습"
    },
    english: {
      currentGrade: "3.0등급",
      expectedGrade: "2등급",
      strength: "매일 160개 주당 320개 이상의 어휘 암기를 수행하는 집중력",
      weakness: "실제의 지문 내주 암기로 문장 속 이해 적용 및 거시적 주제 파악 불이",
      status: "중위권 정체",
      prescription: "학원 시스템에 기반한 규칙적인 어휘 암기 덕분에 학습의 '입력(Input)' 자체가 부정적이지 않음. 연동 전환과 조건 작문 변환에 집중"
    },
    korean: {
      currentGrade: "3.2등급",
      expectedGrade: "2등급",
      strength: "정해진 지문의 빈도 높은 반복과 블랙라벨 문학 다독",
      weakness: "고난도 비문학의 문장 속 이해 적용 및 거시적 주제 파악 불이, 고전문학 이해 부족",
      status: "중상위권 정체",
      prescription: "문학 적용능력과 근거 중심 비문학 해독 역량을 강화하는 연동 전환에 집중"
    },
    science: {
      currentGrade: "3.5등급",
      expectedGrade: "2등급",
      strength: "자습서와 하이탑을 통한 과학 개념을 스스로 이해하는 입력 능력",
      weakness: "이해한 개념을 수학적 공식과 조건으로 전환하는 작용적 불확실 발생",
      status: "중상위권 정체",
      prescription: "텍스트 개념을 데이터 스토리텔링과 그래프 분석 연습으로 전환"
    },
    social: {
      currentGrade: "3.0등급",
      expectedGrade: "2.5등급",
      strength: "미래엔 자습서를 꼼꼼히 하는 텍스트 암기 정력 지속",
      weakness: "실전 시험에서 나오리는 정보와 시각적 매핑 유지 부족",
      status: "중상위권 안정",
      prescription: "기존 완자 기출픽 라인업 100% 독학 유지. 미래엔 자습서 추가 매칭 완료"
    },
    history: {
      currentGrade: "4.0등급",
      expectedGrade: "3.0등급",
      strength: "사관 대줄, 시리즈 학습 개념을 반복으로 이해하는 텍스트 암기 정력",
      weakness: "근거와 흐름의 연결 강도가 약간 처집. 백지인출 역량 부족",
      status: "중하위권 정체",
      prescription: "교과서 핵심 연표와 사료 연계를 중심으로 역설명 및 백지인출 연습"
    },
    chinese: {
      currentGrade: "4.5등급",
      expectedGrade: "4.2등급",
      strength: "학습 습관 자체의 유지 의지",
      weakness: "성조와 발음 기초 확립 부족",
      status: "중하위권 정체",
      prescription: "시중 중국어 문제집 구매 절대 금지. 미래엔 교과서 기준 매일 10분 루틴"
    }
  },
  predictions: {
    optimistic: "3개월 내신 종합 3.3등급 하시 카드 완성 후 확시 할습 종합 1.8등급 수준 마크하여 중경역시 최종 시나리오 달성",
    realistic: "전교 기준 상위 22% 이내 안착, 2등급 이내 2~3과목 확보",
    keyFactor: "학습 시간 자체의 부족이 아닌, '시간 내에 문제를 풀어내는 실전 이미지 연마'와 '풀이 과정을 설명하는 정략적 출력(Output) 연마'가 핵심"
  }
};

// 뱃지 정의
const BADGE_DEFINITIONS = [
  { id: "first_record",    name: "첫 발걸음",      icon: "🎯", description: "첫 학습 기록 작성",              condition: "first_record" },
  { id: "streak_3",        name: "3일 연속!",       icon: "🔥", description: "3일 연속 학습 기록",             condition: "streak", value: 3 },
  { id: "streak_7",        name: "일주일 연속!",     icon: "🔥", description: "7일 연속 학습 기록",             condition: "streak", value: 7 },
  { id: "streak_14",       name: "2주 연속!",       icon: "💪", description: "14일 연속 학습 기록",            condition: "streak", value: 14 },
  { id: "streak_30",       name: "한 달 연속!",      icon: "👑", description: "30일 연속 학습 기록",            condition: "streak", value: 30 },
  { id: "daily_perfect",   name: "올 클리어",       icon: "⭐", description: "하루 모든 과목 100% 달성",        condition: "daily_perfect" },
  { id: "daily_perfect_5", name: "완벽한 5일",      icon: "🌟", description: "올 클리어 5회 달성",              condition: "daily_perfect_count", value: 5 },
  { id: "weekly_90",       name: "주간 달성왕",      icon: "🏆", description: "주간 목표 90% 이상 달성",        condition: "weekly_90" },
  { id: "monthly_master",  name: "월간 마스터",      icon: "💎", description: "모든 과목 월간 목표 100% 달성",   condition: "monthly_master" },
  { id: "subject_master",  name: "과목 마스터",      icon: "🎓", description: "특정 과목 월간 목표 100% 달성",   condition: "subject_master" },
  { id: "records_10",      name: "10일의 기록",      icon: "📝", description: "총 10일 학습 기록 달성",          condition: "total_records", value: 10 },
  { id: "records_30",      name: "30일의 여정",      icon: "📚", description: "총 30일 학습 기록 달성",          condition: "total_records", value: 30 },
  { id: "records_100",     name: "100일의 성장",     icon: "🌈", description: "총 100일 학습 기록 달성",         condition: "total_records", value: 100 },
  { id: "early_bird",      name: "얼리버드",         icon: "🐤", description: "오전 6시 이전에 학습 기록",        condition: "early_bird" },
  { id: "night_owl",       name: "올빼미",           icon: "🦉", description: "자정 이후에 학습 기록",           condition: "night_owl" },
  { id: "comeback",        name: "컴백!",            icon: "💫", description: "3일 이상 공백 후 복귀",           condition: "comeback" }
];
