import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = '물딱지검사기 — 서울 재개발 가계약 전 1분 현금청산 17대 X-ray';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const fontsDir = join(process.cwd(), 'src/assets/fonts');
  const [boldFont, regularFont] = await Promise.all([
    readFile(join(fontsDir, 'NotoSansKR-Bold-og.otf')),
    readFile(join(fontsDir, 'NotoSansKR-Regular-og.otf')),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '50px 64px',
          backgroundColor: '#0B1120',
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          fontFamily: 'NotoSansKR',
          color: '#FFFFFF',
        }}
      >
        {/* 좌측 영역 (폭 58%) */}
        <div
          style={{
            width: '620px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          {/* 상단 브랜드 라인 */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '26px',
            }}
          >
            <svg width="30" height="30" viewBox="0 0 32 32" fill="none">
              <rect
                x="0.6"
                y="0.6"
                width="30.8"
                height="30.8"
                rx="7"
                fill="#1E293B"
                stroke="#334155"
                strokeWidth="1.2"
              />
              <path
                d="M8.6 6.2H18.8L23.4 10.8V25.8H8.6V6.2Z"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path
                d="M18.6 6.2V11H23.4"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              <path
                d="M8.6 15.3L16 11.6L23.4 15.3"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line
                x1="5.2"
                y1="19"
                x2="26.8"
                y2="19"
                stroke="#FFFFFF"
                strokeWidth="2.2"
                strokeLinecap="square"
              />
              <circle cx="23.4" cy="19" r="2.85" fill="#EF4444" />
            </svg>
            <span
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: '#CBD5E1',
                letterSpacing: '-0.02em',
              }}
            >
              물딱지검사기 · 서울 25개구
            </span>
          </div>

          {/* 메인 헤드라인 2줄 (54px Bold) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: '54px',
              fontWeight: 700,
              lineHeight: 1.24,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
              marginBottom: '24px',
            }}
          >
            <span>가계약금 쏘기 전 1분,</span>
            <span>내 빌라 &lsquo;물딱지&rsquo; X-ray</span>
          </div>

          {/* 하단 핵심 요약 바 */}
          <div
            style={{
              display: 'flex',
              fontSize: '22px',
              fontWeight: 400,
              color: '#94A3B8',
              letterSpacing: '-0.02em',
              marginBottom: '34px',
            }}
          >
            17대 현금청산 함정 대조 · 계약서 방어 특약
          </div>

          {/* 서울시보 동기화 라인 */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: '10px',
              paddingTop: '22px',
              borderTop: '1px solid rgba(148, 163, 184, 0.25)',
              fontSize: '16px',
              fontWeight: 400,
              color: '#64748B',
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '9999px',
                backgroundColor: '#10B981',
              }}
            />
            <span>매주 목요일 서울시보 권리산정기준일 · 조례 5대 부칙 반영</span>
          </div>
        </div>

        {/* 우측 영역 (폭 42%): 화이트 공식 진단서 미니 컷 (수직 정직 배치) */}
        <div
          style={{
            width: '428px',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#FFFFFF',
            color: '#0F172A',
            borderRadius: '14px',
            border: '1px solid #CBD5E1',
            boxShadow: '0 28px 64px -12px rgba(0, 0, 0, 0.55)',
            overflow: 'hidden',
          }}
        >
          {/* 상단 4px 딥 네이비 악센트 바 */}
          <div style={{ width: '100%', height: '4px', backgroundColor: '#0F172A' }} />

          {/* 진단서 헤더 */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '15px 22px',
              borderBottom: '1px solid #E5E7EB',
            }}
          >
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>
              물딱지 X-ray 진단서 · 샘플
            </span>
            <div
              style={{
                display: 'flex',
                fontSize: '12px',
                fontWeight: 700,
                color: '#DC2626',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: '6px',
                padding: '4px 10px',
              }}
            >
              현금청산 고위험
            </div>
          </div>

          {/* 진단서 본문 */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '18px 22px 22px',
              gap: '14px',
            }}
          >
            {/* 위치 및 판정 1줄 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '13px', fontWeight: 400, color: '#64748B' }}>
                서울 동작·광진 ○○동 · 신통기획 후보지
              </span>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  fontSize: '18px',
                  fontWeight: 700,
                  lineHeight: 1.38,
                  letterSpacing: '-0.02em',
                  color: '#0F172A',
                }}
              >
                <span>등기부는 깨끗하지만,</span>
                <div style={{ display: 'flex', flexDirection: 'row', gap: '5px' }}>
                  <span>기준일 이후 신축이라</span>
                  <span style={{ color: '#DC2626' }}>입주권이 안 나옵니다</span>
                </div>
              </div>
            </div>

            {/* 3칸 미니 상태 필 (영문 RED/ORANGE 제거) */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '8px',
                fontSize: '11px',
                fontWeight: 700,
                paddingBottom: '12px',
                borderBottom: '1px solid #F1F5F9',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#FEF2F2',
                  color: '#DC2626',
                  borderRadius: '9999px',
                  padding: '3px 9px',
                }}
              >
                <div style={{ width: '6px', height: '6px', borderRadius: '9999px', backgroundColor: '#DC2626' }} />
                <span>위험 1</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#FFFBEB',
                  color: '#B45309',
                  borderRadius: '9999px',
                  padding: '3px 9px',
                }}
              >
                <div style={{ width: '6px', height: '6px', borderRadius: '9999px', backgroundColor: '#D97706' }} />
                <span>주의 1</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  backgroundColor: '#F1F5F9',
                  color: '#334155',
                  borderRadius: '9999px',
                  padding: '3px 9px',
                }}
              >
                <div style={{ width: '6px', height: '6px', borderRadius: '9999px', backgroundColor: '#64748B' }} />
                <span>1단계 미검출 15</span>
              </div>
            </div>

            {/* 입주권 마지노선 돌파 2분할 면적 타임라인 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                <span style={{ color: '#64748B' }}>서울시 신통기획 소급 기준일 대조</span>
                <span style={{ color: '#DC2626' }}>+168일 초과</span>
              </div>

              <div
                style={{
                  position: 'relative',
                  width: '382px',
                  height: '132px',
                  display: 'flex',
                  flexDirection: 'row',
                  borderRadius: '10px',
                  border: '1px solid #E5E7EB',
                  overflow: 'hidden',
                }}
              >
                {/* 좌측 안전 구간 */}
                <div
                  style={{
                    width: '191px',
                    height: '132px',
                    backgroundColor: '#F8FAFC',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748B' }}>
                    안전 구간
                  </span>
                  <span style={{ fontSize: '10px', fontWeight: 400, color: '#94A3B8' }}>
                    2022.01.28 이전
                  </span>
                </div>

                {/* 우측 현금청산 위험 구간 */}
                <div
                  style={{
                    width: '191px',
                    height: '132px',
                    backgroundColor: '#FEF2F2',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-start',
                    alignItems: 'flex-end',
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#DC2626' }}>
                    현금청산 위험 구간
                  </span>
                </div>

                {/* 중앙 세로 점선 + 가로 기준축 SVG 오버레이 */}
                <svg
                  width="382"
                  height="132"
                  viewBox="0 0 382 132"
                  style={{ position: 'absolute', left: 0, top: 0 }}
                >
                  <line
                    x1="191"
                    y1="0"
                    x2="191"
                    y2="132"
                    stroke="#0F172A"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <line x1="16" y1="68" x2="191" y2="68" stroke="#CBD5E1" strokeWidth="2" />
                  <line x1="191" y1="68" x2="366" y2="68" stroke="#DC2626" strokeWidth="2" />
                  <circle cx="191" cy="68" r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                  <circle cx="284" cy="68" r="11" fill="rgba(220, 38, 38, 0.2)" />
                  <circle cx="284" cy="68" r="6" fill="#DC2626" />
                </svg>

                {/* 상단 마지노선 배지 */}
                <div
                  style={{
                    position: 'absolute',
                    left: '146px',
                    top: '10px',
                    width: '90px',
                    display: 'flex',
                    justifyContent: 'center',
                    backgroundColor: '#0F172A',
                    color: '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '3px 6px',
                    borderRadius: '4px',
                  }}
                >
                  입주권 마지노선
                </div>

                {/* 우측 신축 준공 핀 라벨 */}
                <div
                  style={{
                    position: 'absolute',
                    left: '214px',
                    top: '86px',
                    width: '148px',
                    display: 'flex',
                    justifyContent: 'center',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #FECACA',
                    color: '#DC2626',
                    fontSize: '10px',
                    fontWeight: 700,
                    padding: '3px 6px',
                    borderRadius: '4px',
                  }}
                >
                  2022.07.15 준공 (+168일)
                </div>
              </div>
            </div>

            {/* 하단 2열 기준일 비교 */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                borderTop: '1px solid #E5E7EB',
                paddingTop: '12px',
              }}
            >
              <div style={{ width: '50%', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <span style={{ fontSize: '11px', fontWeight: 400, color: '#64748B' }}>
                  입주권 마지노선 (소급)
                </span>
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
                  2022.01.28
                </span>
              </div>
              <div
                style={{
                  width: '50%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  borderLeft: '1px solid #E5E7EB',
                  paddingLeft: '16px',
                }}
              >
                <span style={{ fontSize: '11px', fontWeight: 400, color: '#64748B' }}>
                  이 집 신축 준공일
                </span>
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#DC2626' }}>
                  2022.07.15
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        {
          name: 'NotoSansKR',
          data: regularFont,
          style: 'normal',
          weight: 400,
        },
        {
          name: 'NotoSansKR',
          data: boldFont,
          style: 'normal',
          weight: 700,
        },
      ],
    }
  );
}
