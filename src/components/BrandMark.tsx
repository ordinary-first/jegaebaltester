interface BrandMarkProps {
  size?: number;
  className?: string;
}

/**
 * 《물딱지검사기》 전용 브랜드 심볼 (파비콘·헤더 로고·OG 썸네일 1:1 통일)
 * 딥 네이비 라운드 스퀘어(#0F172A, 곡률 22%) + 등기부 문서 & 지붕 실루엣 + 수평 X-ray 빔 + 레드 포착 점(#EF4444)
 */
export default function BrandMark({ size = 24, className = 'shrink-0' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="7" fill="#0F172A" />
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
  );
}
