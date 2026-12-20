import { describe, expect, it } from 'vitest';
import { computeLawContentHash, MONITORED_SEOUL_LAWS } from './nationalLaw';

describe('국가법령 Diff 감시 목록 및 SHA-256 정규화 해시 테스트', () => {
  it('서울 4대 상위법률·시행령·조례 총 10개 감시 대상이 정의되어 있다', () => {
    expect(MONITORED_SEOUL_LAWS).toHaveLength(10);
    const ordinTargets = MONITORED_SEOUL_LAWS.filter((l) => l.target === 'ordin');
    expect(ordinTargets).toHaveLength(2);
    expect(ordinTargets.every((l) => l.org === '6110000')).toBe(true);
  });

  it('공백·개행 차이만 있는 동일 조문은 같은 SHA-256 해시를 생성한다', () => {
    const h1 = computeLawContentHash('제36조   분양대상자\n 기준');
    const h2 = computeLawContentHash('제36조 분양대상자 기준');
    const h3 = computeLawContentHash('제36조 분양대상자 90㎡ 기준');
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toHaveLength(64);
  });
});
