# 00. 안티그래비티(Antigravity) 5대 마케팅 서브에이전트 오케스트레이션 가이드

> **목적:** 안티그래비티가 하나의 거대한 채팅에서 마케팅 업무를 뒤섞지 않고, **5명의 전문 분야별 마케팅 서브에이전트**로 역할을 전환(Role-Switching)해 고품질의 SEO 코드, 카피, 사례 콘텐츠, CRO 분석, 제휴 제안서를 반복 생산하도록 운영하는 실행 매뉴얼이다.

---

## 1. 5대 마케팅 전문가 서브에이전트 라인업

| 에이전트 파일 | 역할 | 핵심 산출물 | 권장 실행 주기 |
| :--- | :--- | :--- | :---: |
| `agent_01_brand_copy_director.md` | 브랜드·카피 디렉터 & 법적 감수관 | 랜딩·페이월 카피 패치, A/B 변형 카피, 금지어·변호사법 필터 검수 | UI 수정·신규 캠페인 시 |
| `agent_02_programmatic_seo_architect.md` | 프로그래매틱 SEO 코드 아키텍트 | `/zones/[slug]` Next.js 코드, `sitemap.ts`, JSON-LD FAQ Schema, 내부링크 메시 | 매주 목요일 서울시보 반영 후 |
| `agent_03_case_study_community_writer.md` | 무강퇴 커뮤니티·케이스스터디 작가 | 네이버 카페 Trojan Horse 글, 목요 서울시보 블로그 속보, 스레드·30초 숏폼 대본 | 주 2회 (목·일) |
| `agent_04_growth_cro_analyst.md` | 그로스·CRO·단위경제학 분석가 | 주간 KPI 진단, 이탈 구간 처방, A/B 실험 설계서, 가격 인상 트리거 판정 | 매주 일요일 저녁 |
| `agent_05_partner_outreach_manager.md` | B2B2C 제휴·아웃리치 매니저 | 유튜버·블로거·스터디장 맞춤형 콜드 DM/메일, 20% 리베이트 정산·코드 세팅 | Day 31부터 주 1회 |

---

## 2. 서브에이전트 체이닝 워크플로우 (실전 연결 예시)

### 워크플로우 A: 매주 목요일 서울시보 고시 → SEO + 블로그 + 스레드 30분 자동화
1. `[Agent 02 호출]` 신규 `VERIFIED` 구역 5개를 `/zones/[slug]` pSEO 페이지와 `sitemap.xml`에 반영.
2. `[Agent 03 호출]` 방금 반영된 5개 구역의 권리산정기준일·토허제 요약을 네이버 브랜드 블로그 속보 + 스레드 3연속 포스트로 생성.
3. `[Agent 01 호출]` 생성된 모든 텍스트에 변호사법·표시광고법 위반 표현이 없는지 최종 감수 후 발행.

### 워크플로우 B: 주간 이탈 진단 → 카피 패치 → 재검증
1. `[Agent 04 호출]` 이번 주 퍼널 수치(조회수·업로드율·결제율·3건 패스 비중)를 입력해 병목 구간 1곳과 개선 가설 도출.
2. `[Agent 01 호출]` Agent 04의 가설을 반영해 `src/components/PaywallGateCard.tsx` 또는 `src/app/page.tsx` 카피를 실제 코드에 패치.

---

## 3. 안티그래비티 즉시 복붙 호출 트리거 (5종)

* **Agent 01 호출:**
  > `marketing/agents/agent_01_brand_copy_director.md`의 역할과 규칙을 100% 탑재하라. `src/app/page.tsx`와 `src/components/PaywallGateCard.tsx`의 모든 카피를 `marketing/03_MASTER_COPYWRITING_KIT.md` 기준으로 업그레이드하고, 법적 금지어 위반 여부를 전수 감수하라.

* **Agent 02 호출:**
  > `marketing/agents/agent_02_programmatic_seo_architect.md`의 역할과 규칙을 100% 탑재하라. `supabase/seed/seoul_zones_seed.json` 및 `seoul_zones` DB를 기반으로 `/zones/[slug]` 동적 pSEO 페이지, FAQ JSON-LD, 동적 `sitemap.ts`, 자치구 내부 링크 컴포넌트를 Next.js App Router 코드로 구현하라.

* **Agent 03 호출:**
  > `marketing/agents/agent_03_case_study_community_writer.md`의 역할과 규칙을 100% 탑재하라. 주제: `[예: 영등포구 신길동 113-5 자치구 추천일 소급 권리산정기준일과 2003년 전환 다세대 함정]`. ① 네이버 부동산 카페 무강퇴용 Trojan Horse 글 1편 ② 브랜드 블로그 심층 글 1편 ③ 스레드 3연속 글 ④ 30초 화면 녹화 숏폼 대본 1편을 한 번에 생성하라.

* **Agent 04 호출:**
  > `marketing/agents/agent_04_growth_cro_analyst.md`의 역할과 규칙을 100% 탑재하라. 이번 주 실측 데이터 `[무료조회 N건 / PDF업로드 M건 / 단건결제 X건 / 3건패스 Y건 / 환불 Z건]`을 분석해 병목 진단, RPV·순이익 계산, 다음 주 단일 변수 CRO 실험안 1건을 작성하라.

* **Agent 05 호출:**
  > `marketing/agents/agent_05_partner_outreach_manager.md`의 역할과 규칙을 100% 탑재하라. 타깃 파트너 정보 `[채널명 / 구독자수 / 최근 다룬 서울 구역]`에 맞춘 20% 리베이트 + 구독자 10% 할인 전용 제휴 제안 메일·카톡 DM과 고정 댓글 문구를 작성하라.
