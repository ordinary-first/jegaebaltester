export const RULE_ENGINE_VERSION = 'v2.2.0';

export const REDEV_TRANSFER_EXCEPTION_YEARS = {
  HOLD: 10,
  RESIDE: 5,
} as const;

export const MOA_TRANSFER_EXCEPTION_YEARS = {
  HOLD: 5,
  RESIDE: 3,
} as const;

export const SEOUL_ORDINANCE_DATES = {
  UNLICENSED_CUTOFF: '1989-01-24', // 서울시 특정무허가건축물('뚜껑') 기준일
  CONVERSION_AND_SMALL_LOT: '2003-12-30', // 다가구→다세대 전환 및 90㎡ 과소필지 부칙 기준일
  SPLIT_PREVENTION_2008: '2008-07-30', // 지분 쪼개기 방지 조례 개정일 (재정비촉진지구 합산 기준일)
  SPLIT_PREVENTION_2010: '2010-07-15', // 권리산정기준일 일괄 적용 기준일
  ORDINANCE_REPEAL_2010: '2010-07-16', // 서울시 30~90㎡ 과소필지 부칙 삭제 기준일
  PRE_TRANSFER_EXEMPTION_2018: '2018-01-24', // 투기과열지구 재개발 사업시행인가 신청 양도제한 예외 기준일
  SHINTONG_BULK_2022: '2022-01-28', // 신통기획·모아타운 1차 일괄 기준일
  PUBLIC_COMPLEX_DEFAULT: '2021-06-29', // 도심공공주택복합사업 우선공급기준일
  MOA_REFORM_2026_10: '2026-10-01', // 서울시 모아통합기획 개편 기준일 (신규 공모 구역부터 소유권보존등기 접수일 기준 통합 강화)
} as const;

export const MIN_LAND_ONLY_AREA_M2 = 90; // 서울시 조례 제36조 토지 단독 분양 최소 면적
export const MIN_LAND_ONLY_ABSOLUTE_M2 = 30; // 30㎡ 미만은 2003.12.30 부칙 예외 없이 현금청산
export const PROMOTION_RENTAL_MIN_AREA_M2 = 40; // 재정비촉진지구 존치구역 2008.07.30 이후 신축 임대 최소면적 기준
export const CONVERSION_SMALL_AREA_M2 = 60; // 2003.12.30 이전 전환 다세대 소형 공급 분기점
export const MOA_EXCLUSION_NEW_YEARS = 10; // 모아타운 신축 제척 주의 연한
export const TOHEOJE_MIN_AREA_M2 = {
  RESIDENTIAL: 6, // 주거지역 토지거래허가 기준 대지지분 (6㎡ 초과)
  COMMERCIAL_INDUSTRIAL: 15, // 상업·공업지역 토지거래허가 기준 대지지분 (15㎡ 초과)
} as const;

export const LAW_SOURCE_URLS = {
  DOJUNG_ACT: 'https://www.law.go.kr/법령/도시및주거환경정비법',
  MOA_ACT: 'https://www.law.go.kr/법령/빈집및소규모주택정비에관한특례법',
  PUBLIC_HOUSING_ACT: 'https://www.law.go.kr/법령/공공주택특별법',
  PRIVATE_COMPLEX_ACT: 'https://www.law.go.kr/법령/도심복합개발지원에관한법률',
  DOCHOK_ACT: 'https://www.law.go.kr/법령/도시재정비촉진을위한특별법',
  SEOUL_DOJUNG_ORD: 'https://www.law.go.kr/자치법규/서울특별시도시및주거환경정비조례',
  SEOUL_MOA_ORD: 'https://www.law.go.kr/자치법규/서울특별시빈집및소규모주택정비에관한조례',
  REAL_ESTATE_TX_ACT: 'https://www.law.go.kr/법령/부동산거래신고등에관한법률',
  HOUSING_SUPPLY_RULE: 'https://www.law.go.kr/법령/주택공급에관한규칙',
  LAND_PLANNING_ACT: 'https://www.law.go.kr/법령/국토의계획및이용에관한법률',
  BUILDING_ACT: 'https://www.law.go.kr/법령/건축법',
  CIVIL_EXECUTION_ACT: 'https://www.law.go.kr/법령/민사집행법',
} as const;

export const SEVERITY_WEIGHT: Record<'RED' | 'ORANGE' | 'YELLOW' | 'PASS', number> = {
  RED: 4,
  ORANGE: 3,
  YELLOW: 2,
  PASS: 1,
};
