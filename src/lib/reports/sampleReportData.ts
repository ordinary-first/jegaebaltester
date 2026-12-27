import {
  buildKakaoMessagesForReport,
  buildLieDetectorItems,
  OVERALL_VERDICT_META,
  type PrecisionReportData,
} from '@/lib/reports/reportModel';

/**
 * 100% 공개 전용 샘플 페이지(/sample-report) 정적 데이터 세트
 * - DB·API 호출 없이 0.1초 만에 렌더링
 * - 상도15구역 2026년 12월 실제 진행 단계(사업시행계획인가 공람 · 신탁방식) 및 2022.01.28 소급 기준일 사례 기반
 */
export const SAMPLE_REPORT_DATA: PrecisionReportData = {
  reportId: 'sample-sangdo15-2022',
  isSample: true,
  auditDate: '2026-12-26',
  address: '서울특별시 동작구 상도동 ○○-○',
  unitName: '201호',
  guName: '동작구',
  dongName: '상도동',
  zoneName: '상도15구역 주택정비형 재개발사업 (신속통합기획 · 신탁방식)',
  projectTypeLabel: '사업시행계획인가(공람) 단계 · 관리처분인가 이전',
  stageDetailLabel:
    '2025.04.03 정비구역 지정 · 2025.12.18 사업시행자(신탁사) 지정 · 2026.11.26 사업시행계획인가 공람 기준',
  rightsCutoffDate: '2022-01-28',
  overallStatus: 'DISQUALIFIED',
  overallVerdict: 'HOLD_CONTRACT',
  counts: {
    disqualified: 1,
    fieldVerify: 1,
    conditionNote: 3,
    clear: 12,
  },
  headlineConclusion: OVERALL_VERDICT_META.HOLD_CONTRACT.headline,
  immediateAction: {
    title:
      '가계약금 송금을 보류하고 동작구청 주거정비과·사업시행자(신탁사)에 기준일 예외 해당 여부부터 확인하세요',
    detail:
      '상도15구역(신속통합기획) 권리산정기준일(2022.01.28) 이후 소유권보존등기(2022.08.04) 및 착공(2022.02.18)이 진행된 신축 다세대는 원칙적으로 현금청산 대상입니다. 아래 30초 전화 대본으로 동작구청 주거정비과와 사업시행자(신탁사)에 예외 인정 여부를 먼저 확인해야 합니다.',
    targetTab: 'call',
    ctaLabel: '구청·신탁사 30초 대본 바로 보기 ↓',
  },
  criticalItems: [
    {
      id: 'R01',
      status: 'DISQUALIFIED',
      title: '사업별 법정 기준 시점 대조 (소급 기준일 이후 소유권보존등기일 초과)',
      lawRef: '도시정비법 제77조 제1항 제4호 · 서울시보 고시',
      timeline: {
        cutoffDate: '2022.01.28',
        cutoffLabel: '입주권 마지노선 (소급 기준일)',
        eventDate: '2022.08.04',
        eventLabel: '이 집 법정 기준 시점 (소유권보존등기일)',
        deltaText: '+188일 초과',
        subDetail: '착공 2022.02.18 (+21일) · 준공 2022.07.15 (+168일)',
        isExceeded: true,
      },
      comparisonRows: [
        {
          label: '건축허가일',
          propertyValue: '2022.02.04',
          legalStandard: '2022.01.28 이전 허가',
          verdict: '+7일 초과',
          status: 'DISQUALIFIED',
        },
        {
          label: '착공신고일',
          propertyValue: '2022.02.18',
          legalStandard: '2022.01.28 이전 착공',
          verdict: '+21일 초과',
          status: 'DISQUALIFIED',
        },
        {
          label: '사용승인일 (준공)',
          propertyValue: '2022.07.15',
          legalStandard: '2022.01.28 이전 준공',
          verdict: '+168일 초과',
          status: 'DISQUALIFIED',
        },
        {
          label: '소유권보존등기일 (법정 기준)',
          propertyValue: '2022.08.04',
          legalStandard: '2022.01.28 이전 보존등기',
          verdict: '+188일 초과',
          status: 'DISQUALIFIED',
        },
      ],
      plainSummary: [
        '일반 재개발·신속통합기획의 법정 대조 기준인 소유권보존등기일(2022.08.04)이 상도15구역 권리산정기준일(2022.01.28)보다 188일 늦고, 착공신고일(2022.02.18 · +21일)과 사용승인일(2022.07.15 · +168일) 역시 모두 기준일을 초과해 신축 지분 쪼개기 제한 대상에 걸립니다.',
        '동작구청 주거정비과와 사업시행자(신탁사)에서 별도 예외 사유를 서면 확인받지 못하면 입주권 대신 감정평가액 기준 현금청산으로 전환되어 매수가 대비 수억 원대 손실로 이어질 수 있습니다.',
      ],
      expertNote:
        '실무 참고: 서울시 신속통합기획 일괄 권리산정기준일(2022.01.28) 소급 적용은 조례 예외 규정 및 행정소송 판례에 따라 다툼의 여지가 있을 수 있습니다. 다만 매수자가 소송 리스크와 수년의 자금 묶임을 떠안고 진입하는 것은 치명적이므로, 보수적 관점에서 \'계약 보류 권고\'로 분류합니다.',
    },
    {
      id: 'R14',
      status: 'CONDITION_NOTE',
      title: '토지거래허가구역 전면 실거주 2년 의무',
      lawRef: '부동산거래신고법 제11조 · 서울시 고시',
      comparisonRows: [
        {
          label: '토지거래허가 지정 범위',
          propertyValue: '구역 전면 지정 (주거용 포함)',
          legalStandard: '전면 지정 시 2년 실거주 필수',
          verdict: '실거주 필수',
          status: 'CONDITION_NOTE',
        },
        {
          label: '지정 만료 예정일',
          propertyValue: '2027.01.28까지 (재지정 연장 가능)',
          legalStandard: '잔금 전 관할 구청 허가 필수',
          verdict: '갭투자 불가',
          status: 'CONDITION_NOTE',
        },
      ],
      plainSummary: [
        '입주권 결격 사유는 아니나 상도15구역은 2027.01.28까지 전면 토지거래허가구역으로 지정되어 있어 전세를 끼고 매수하는 갭투자가 원칙적으로 허가되지 않습니다.',
        '2년 실거주 조건을 충족할 수 있고 기존 임차인 퇴거 일정이 맞을 때만 계약해야 하며, 토지거래 불허가 시 계약 무효 특약을 반드시 넣어야 합니다.',
      ],
    },
    {
      id: 'R13',
      status: 'CONDITION_NOTE',
      title: '등기부 을구 과거 임차권등기명령 말소 이력 1건',
      lawRef: '주택임대차보호법 제3조의3 · 등기부 을구',
      comparisonRows: [
        {
          label: '말소사항 포함 을구 이력',
          propertyValue: '과거 임차권등기명령 1건 (말소 완료)',
          legalStandard: '보증금 반환 분쟁 및 미정산 여부 확인',
          verdict: '정산 조건 확인',
          status: 'CONDITION_NOTE',
        },
        {
          label: '현재 유효 근저당·압류',
          propertyValue: '말소되지 않은 압류·가압류 없음',
          legalStandard: '잔금일 동시 말소 조건 확인',
          verdict: '공부 결격 없음',
          status: 'CLEAR',
        },
      ],
      plainSummary: [
        '입주권 결격 사유는 아니나 과거 세입자 보증금 반환 지연으로 임차권등기명령이 등재됐다 말소된 이력이 있어 매도인의 자금 여력과 세금 체납 여부를 점검해야 합니다.',
        '잔금일 전 국세·지방세 완납증명서와 현 임차인 보증금 정산 확약서를 확인하면 보증금 인수 분쟁을 예방할 수 있습니다.',
      ],
    },
  ],
  crossCheckRows: [
    {
      item: '전유부 용도',
      courtValue: '공동주택(다세대주택)',
      districtValue: '공동주택(다세대주택)',
      status: 'MATCH',
      verdictLabel: '일치',
    },
    {
      item: '위반건축물 표기',
      courtValue: '등기부 미표기',
      districtValue: '위반건축물 표기 없음',
      status: 'MATCH',
      verdictLabel: '일치',
    },
    {
      item: '전유면적',
      courtValue: '36.48㎡',
      districtValue: '36.48㎡',
      status: 'MATCH',
      verdictLabel: '일치',
    },
    {
      item: '대장 변동사항 · 원본 확인',
      courtValue: '2022.07.15 사용승인 · 최초 신축',
      districtValue: '건축HUB 공공 API · 전환 이력 없음',
      status: 'MATCH',
      verdictLabel: '일치',
    },
  ],
  all17Items: [
    {
      id: 'R01',
      area: '사업별 법정 기준 시점 대조 (착공·허가·준공·등기)',
      sourceDoc: '건축물대장·등기부·서울시보',
      extractedValue: '이 집 착공신고일 2022.02.18 (준공 2022.07.15) · 착공 +21일 초과',
      lawRef: '도시정비법 제77조 · 서울시보 고시',
      status: 'DISQUALIFIED',
    },
    {
      id: 'R06',
      area: '동일인 다물권·세대 합산 여부',
      sourceDoc: '매도인 과세증명서·확인서 대조',
      extractedValue: '등기부 확인 불가 · 집주인 다물권 서류·확인서 특약 필수',
      lawRef: '도시정비법 제39조 제1항 제3호',
      status: 'FIELD_VERIFY',
    },
    {
      id: 'R14',
      area: '토지거래허가구역 전면 지정 여부',
      sourceDoc: '서울시 고시',
      extractedValue: '전면 실거주 2년 필수 (~2027.01.28 · 연장 가능)',
      lawRef: '부동산거래신고법 제11조',
      status: 'CONDITION_NOTE',
    },
    {
      id: 'R13',
      area: '등기부 을구 권리제한·임차권 이력',
      sourceDoc: '등기부등본(말소사항 포함)',
      extractedValue: '과거 임차권등기명령 말소 이력 1건',
      lawRef: '주택임대차보호법 제3조의3',
      status: 'CONDITION_NOTE',
    },
    {
      id: 'R07',
      area: '투기과열지구 5년 재당첨 제한',
      sourceDoc: '매수자 체크리스트 대조',
      extractedValue: '공부 단독 판별 불가 · 매수자 본인·세대원 5년 내 재당첨 이력 확인 필요',
      lawRef: '도시정비법 제72조 제6항',
      status: 'CONDITION_NOTE',
    },
    {
      id: 'R08',
      area: '근린생활시설 불법 주거 여부',
      sourceDoc: '건축물대장 전유부',
      extractedValue: '공부상 공동주택(다세대) 표기 (현장 무단 용도변경·쪼개기 별도 확인)',
      lawRef: '서울시 도시정비조례 제36조',
      status: 'CLEAR',
    },
    {
      id: 'R02',
      area: '다가구→다세대 전환일 대조',
      sourceDoc: '건축물대장·등기부 표제부',
      extractedValue: '최초 신축 다세대 · 전환 이력 없음',
      lawRef: '서울시 도시정비조례 부칙',
      status: 'CLEAR',
    },
    {
      id: 'R12',
      area: '위반건축물 등재 여부',
      sourceDoc: '건축물대장 표제부',
      extractedValue: '위반건축물 표기 없음 (2층 기준층)',
      lawRef: '건축법 제79조',
      status: 'CLEAR',
    },
    {
      id: 'R09',
      area: '과소필지(30~90㎡) 기준 대조',
      sourceDoc: '토지대장·등기부 표제부',
      extractedValue: '주거용 건물 보유 · 대지지분 24.8㎡',
      lawRef: '서울시 도시정비조례 제36조',
      status: 'CLEAR',
    },
    {
      id: 'R10',
      area: '공유지분 양도제한 및 대표 토지등소유자',
      sourceDoc: '등기부 갑구 소유권',
      extractedValue: '단독 소유 1인 (지분 1/1)',
      lawRef: '도시정비법 제39조 제1항 제1호',
      status: 'CLEAR',
    },
    {
      id: 'R11',
      area: '무허가건축물 기준일 대조',
      sourceDoc: '건축물대장 표제부',
      extractedValue: '적법 허가 건축물 등재 확인',
      lawRef: '서울시 도시정비조례 부칙',
      status: 'CLEAR',
    },
    {
      id: 'R15',
      area: '토지·건축물 소유자 분리 여부',
      sourceDoc: '토지등기부·건물등기부',
      extractedValue: '대지권 일체 등기 · 소유자 일치',
      lawRef: '도시정비법 제77조 제1항 제3호',
      status: 'CLEAR',
    },
    {
      id: 'R05',
      area: '투기과열지구 조합원·토지등소유자 지위 양도 제한',
      sourceDoc: '서울시 고시·추진단계',
      extractedValue: '사업시행계획인가(공람) 단계 (신탁방식 · 관리처분인가 이전)',
      lawRef: '도시정비법 제39조 제2항',
      status: 'CLEAR',
    },
    {
      id: 'R03',
      area: '도심공공주택복합 우선공급기준일 (취득일)',
      sourceDoc: '서울시·국토부 고시',
      extractedValue: '민간 신속통합기획 · 신탁방식 (공공복합 비대상)',
      lawRef: '공공주택특별법 제40조의10',
      status: 'CLEAR',
    },
    {
      id: 'R04',
      area: '필지 분할 등기일 및 사도(도로) 지분 여부',
      sourceDoc: '토지대장·등기부',
      extractedValue: '지목 대지 · 기준일 이후 분할 없음',
      lawRef: '도시정비법 제77조 제1항 제1호',
      status: 'CLEAR',
    },
    {
      id: 'R16',
      area: '재정비촉진지구 존치구역 합산 여부',
      sourceDoc: '서울시 재정비촉진계획 고시',
      extractedValue: '재정비촉진지구 존치구역 비대상',
      lawRef: '도시재정비촉진법 제20조',
      status: 'CLEAR',
    },
    {
      id: 'R17',
      area: '분양신청 및 구역 추진 현황',
      sourceDoc: '서울시보·동작구 고시',
      extractedValue: '상도15구역 사업시행계획인가(공람) 단계 · 신탁방식 등재 확인',
      lawRef: '도시정비법 제72조 · 제73조',
      status: 'CLEAR',
    },
  ],
  defenseKit: {
    kakaoTones: buildKakaoMessagesForReport({
      fullAddress: '서울특별시 동작구 상도동 ○○-○',
      unitName: '201호',
      guName: '동작구',
      zoneName: '상도15구역',
      rightsCutoffDate: '2022.01.28',
    }),
    lieDetectorItems: buildLieDetectorItems({
      guName: '동작구',
      zoneName: '상도15구역',
      rightsCutoffDate: '2022.01.28',
    }),
    clauses: [
      {
        title: '제1특약: 권리산정기준일(2022.01.28) 위반·입주권 미부여 시 계약 해제 및 전액 반환',
        body: '매도인은 본 목적물(서울특별시 동작구 상도동 ○○-○ 201호)이 잔금일 기준 상도15구역 권리산정기준일(2022.01.28) 적용 및 예외 요건에 따라 단독 분양자격(입주권) 취득에 결격 사유가 없음을 진술·보증한다. 만일 잔금일 이전 동작구청 주거정비과 또는 사업시행자(신탁사) 확인 결과 단독 분양자격이 부여되지 않거나 현금청산·합산 분양 대상임이 확인될 경우, 매수인은 본 계약을 즉시 해제할 수 있으며 매도인은 수령한 계약금 및 중도금 전액을 3영업일 이내에 지체 없이 반환한다.',
      },
      {
        title: '제2특약: 매도인 다물권 미보유 확인서 교부 및 국세·지방세 완납·임차권 정산',
        body: '매도인은 본인·배우자(세대 분리 포함)·동일 세대원이 상도15구역 내에 추가 주택·토지·공유지분을 보유하고 있지 않음을 확인하며, 계약 체결 시 도시정비법 제122조 근거 매도인 사실확인서와 동작구 지방세 세목별 과세증명서(재산세)를 교부한다. 또한 과거 임차권등기명령 이력과 관련해 잔금일 전까지 국세·지방세 완납증명서 및 현 임차인 보증금 정산 확인서를 제시한다.',
      },
      {
        title: '제3특약: 토지거래허가 불허가 시 계약 무효 및 계약금 반환',
        body: '본 계약은 동작구청의 토지거래허가 처분을 정지조건으로 하며, 매수인의 귀책사유 없이 토지거래허가가 불허가되거나 보완 불능으로 반려될 경우 본 계약은 소급하여 무효로 하고 매도인은 수령한 계약금 전액을 3영업일 이내에 반환한다.',
      },
    ],
    districtCall: {
      deptName: '동작구청 주거정비과 / 사업시행자(신탁사)',
      intro:
        '안녕하세요. 동작구 상도동 ○○-○ 201호(상도15구역 · 신탁방식) 매수를 검토 중인 민원인입니다. 가계약 전 권리산정기준일과 입주권 자격 관련해 예/아니오로 확인할 수 있는 3가지만 여쭤보려고 전화드렸습니다.',
      questions: [
        {
          no: 1,
          question:
            '상도동 ○○-○번지가 상도15구역 권리산정기준일 2022년 1월 28일 적용 대상이 맞고, 2022년 2월 18일 착공·7월 15일 사용승인 다세대 주택은 단독 분양자격 예외에 해당하나요?',
          checkPoint: '예외 인정 여부와 해당 고시 단서 조항을 예/아니오로 확답받기',
        },
        {
          no: 2,
          question:
            '현재 사업시행계획인가(공람) 단계인데, 기준일 이후 착공으로 단독 분양자격이 제한된다면 향후 관리처분계획 수립·분양신청 시점에도 사업시행자(신탁사) 기준으로 현금청산 대상에서 구제될 가능성이 없나요?',
          checkPoint: '향후 관리처분 단계 구제 불가 여부와 소송·예외 기준을 담당자 육성으로 재확인하기',
        },
        {
          no: 3,
          question:
            '현재 상도15구역 토지거래허가구역 지정 기한(2027년 1월 28일) 연장 여부와 실거주 2년 요건 외에 최근 사업시행계획 공람 관련 구역계·행위제한 변동 사항이 있나요?',
          checkPoint: '토허제 허가 필요 서류와 동작구청·신탁사 담당자 성함·내선번호 메모하기',
        },
      ],
      closing:
        '정확하게 안내해 주셔서 감사합니다. 기록용으로 담당 주무관님(또는 신탁사 담당자님) 성함과 내선번호만 메모해 두어도 괜찮을까요?',
    },
  },
  checklistItems: [
    {
      key: 'multiProperty',
      label: '매도인 본인·배우자·동일 세대원의 구역 내 추가 주택 보유 여부 서면 확인',
    },
    {
      key: 'districtCall',
      label: '동작구청 주거정비과·사업시행자(신탁사) 통화로 기준일 예외 여부 확인',
    },
    {
      key: 'clauseAgreed',
      label: '4단 방어 특약 문구의 계약서 삽입 합의 완료',
    },
  ],
  sellerDeclaration: {
    legalBasis:
      '「도시 및 주거환경정비법」 제122조(권리·의무 승계 및 서류 인계), 제39조(조합원의 자격), 제77조(주택 등 건축물을 분양받을 권리의 산정 기준일)',
    statements: [
      '매도인 본인·배우자(세대 분리 포함)·미혼 19세 미만 자녀 및 동일 세대원은 상도15구역 및 결합개발 인접 구역 내에 본 목적물(서울특별시 동작구 상도동 ○○-○ 201호) 외의 추가 주택·토지·공유지분을 보유하고 있지 않습니다.',
      '본 목적물은 상도15구역 권리산정기준일(2022.01.28) 이후 신축(허가·착공·사용승인·보존등기), 필지 분할, 다가구→다세대 전환, 토지·건물 소유자 분리 취득 등 단독 분양자격 제한 사유에 해당하지 않음을 확인합니다.',
      '위 진술과 다른 사실이 확인되어 매수인이 단독 분양자격을 부여받지 못하거나 합산 분양·현금청산 손해가 발생할 경우, 매수인의 계약 해제 및 기 수령 금원 전액 반환 요청에 이의 없이 응합니다.',
    ],
  },
};
