#!/usr/bin/env node
/**
 * 물딱지검사기 자동 법령 무결성 가드 (Zero-Hallucination Legal Integrity Guard)
 *
 * 어느 컴퓨터·세션·CI에서 실행해도 아래 5대 불변 원칙을 기계적으로 강제한다:
 *   Gate 1. SSOT 강제: src/lib/rules/ 바깥 소스 파일에 법령 기준일 하드코딩 금지
 *   Gate 2. 추적 매트릭스 무결성: docs/legal_audit/LEGAL_TRACEABILITY_MATRIX.md에 R01~R17 + X01~X04 완비
 *   Gate 3. 50개 구역 시드 Layer 2 정합성: 필수 법령 플래그 누락 및 기존 모아타운 오태깅 차단
 *   Gate 4. 법령 Diff 감시 커버리지: MONITORED_SEOUL_LAWS가 R01~R17 100% 커버
 *   Gate 5. 변호사법 금지 단정 표현 차단: src/lib/rules/ 내 금지어 스캔
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const failures = [];

function walkFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.next') continue;
      walkFiles(full, exts, out);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

// ============================================================================
// Gate 1: src/lib/rules/ 바깥의 법령 기준일 문자열 하드코딩 금지 (SSOT 강제)
// ============================================================================
const FORBIDDEN_DATE_LITERALS = [
  '1989-01-24',
  '2003-12-30',
  '2008-07-30',
  '2010-07-15',
  '2010-07-16',
  '2018-01-24',
  '2021-06-29',
  '2026-10-01',
];

const SSOT_ALLOWED_PREFIXES = [
  path.join(ROOT, 'src', 'lib', 'rules'),
  // SEO 가이드/샘플 리포트 등 순수 정적 콘텐츠·예시 파일은 제외
  path.join(ROOT, 'src', 'lib', 'seo'),
  path.join(ROOT, 'src', 'app', 'sample-report'),
  path.join(ROOT, 'src', 'components', 'xray'),
  path.join(ROOT, 'src', 'components', 'home'),
  path.join(ROOT, 'src', 'lib', 'parsers', 'registryVision.ts'),
];

const srcFiles = walkFiles(path.join(ROOT, 'src'), ['.ts', '.tsx']).filter(
  (f) => !f.endsWith('.test.ts') && !f.endsWith('.test.tsx')
);

for (const file of srcFiles) {
  if (SSOT_ALLOWED_PREFIXES.some((prefix) => file.startsWith(prefix))) {
    continue;
  }
  const content = fs.readFileSync(file, 'utf8');
  for (const literal of FORBIDDEN_DATE_LITERALS) {
    const quotedRe = new RegExp(`['"\`]${literal}['"\`]`);
    if (quotedRe.test(content)) {
      const rel = path.relative(ROOT, file).replace(/\\/g, '/');
      failures.push(
        `[Gate 1 · SSOT 위반] ${rel}: 법령 기준일 '${literal}'을 직접 하드코딩했습니다. src/lib/rules/constants.ts 또는 policies.ts를 import하세요.`
      );
    }
  }
}

// ============================================================================
// Gate 2: LEGAL_TRACEABILITY_MATRIX.md 완비 검사 (R01~R17 + X01~X04 + 공식 URL)
// ============================================================================
const matrixPath = path.join(ROOT, 'docs', 'legal_audit', 'LEGAL_TRACEABILITY_MATRIX.md');
if (!fs.existsSync(matrixPath)) {
  failures.push('[Gate 2 · 매트릭스 누락] docs/legal_audit/LEGAL_TRACEABILITY_MATRIX.md 파일이 없습니다.');
} else {
  const matrixText = fs.readFileSync(matrixPath, 'utf8');
  const requiredRules = [
    ...Array.from({ length: 17 }, (_, i) => `R${String(i + 1).padStart(2, '0')}`),
    'X01',
    'X02',
    'X03',
    'X04',
  ];
  for (const code of requiredRules) {
    if (!new RegExp(`\\*\\*${code}\\*\\*`).test(matrixText)) {
      failures.push(`[Gate 2 · 매트릭스 누락] LEGAL_TRACEABILITY_MATRIX.md에 ${code} 항목이 누락되었습니다.`);
    }
  }
  const officialUrls = matrixText.match(/https:\/\/www\.(?:law|scourt)\.go\.kr/g) ?? [];
  if (officialUrls.length < 15) {
    failures.push(
      `[Gate 2 · 1차 출처 부족] LEGAL_TRACEABILITY_MATRIX.md에 공식 1차 법령/판례 URL이 ${officialUrls.length}건뿐입니다(최소 15건 이상 필수).`
    );
  }
}

// ============================================================================
// Gate 3: supabase/seed/seoul_zones_seed.json 50개 구역 Layer 2 정합성 검사
// ============================================================================
const seedPath = path.join(ROOT, 'supabase', 'seed', 'seoul_zones_seed.json');
if (!fs.existsSync(seedPath)) {
  failures.push('[Gate 3 · 시드 누락] supabase/seed/seoul_zones_seed.json 파일이 없습니다.');
} else {
  const zones = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const requiredKeys = [
    'is_pre_20100716_ordinance_zone',
    'project_app_before_20180124',
    'is_delayed_over_3yr_after_start',
    'is_retention_zone',
    'has_cutoff_litigation',
    'base_date_compare_target',
    'has_construction_start_exception',
    'toheoje_area_threshold_m2',
  ];
  zones.forEach((z, idx) => {
    for (const key of requiredKeys) {
      if (!(key in z)) {
        failures.push(
          `[Gate 3 · 시드 누락] seoul_zones_seed.json[${idx}] (${z.zone_name}): '${key}' 필드가 누락되었습니다.`
        );
      }
    }
    if (
      z.project_law === 'MOA_TOWN' &&
      z.rights_cutoff_date &&
      z.rights_cutoff_date < '2026-10-01' &&
      (z.has_construction_start_exception !== true ||
        z.base_date_compare_target !== 'CONSTRUCTION_START')
    ) {
      failures.push(
        `[Gate 3 · 모아타운 오태깅] seoul_zones_seed.json[${idx}] (${z.zone_name}): 2026.10 이전 기존 모아타운은 CONSTRUCTION_START / has_construction_start_exception=true 여야 합니다.`
      );
    }
  });
}

// ============================================================================
// Gate 4: nationalLaw.ts MONITORED_SEOUL_LAWS가 R01~R17 100% 커버하는지 검사
// ============================================================================
const nationalLawPath = path.join(ROOT, 'src', 'lib', 'external', 'nationalLaw.ts');
if (fs.existsSync(nationalLawPath)) {
  const nlText = fs.readFileSync(nationalLawPath, 'utf8');
  const covered = new Set(nlText.match(/R(?:0[1-9]|1[0-7])/g) ?? []);
  for (let i = 1; i <= 17; i++) {
    const code = `R${String(i).padStart(2, '0')}`;
    if (!covered.has(code)) {
      failures.push(
        `[Gate 4 · 법령 감시 공백] src/lib/external/nationalLaw.ts MONITORED_SEOUL_LAWS에 ${code} 매핑이 누락되었습니다.`
      );
    }
  }
}

// ============================================================================
// Gate 5: src/lib/rules/ 변호사법 위반 단정 표현 정적 스캔
// ============================================================================
const FORBIDDEN_CLAIMS = ['100% 입주권', '법적 보장', '안전하게 계약', '확실히 받'];
const ruleFiles = walkFiles(path.join(ROOT, 'src', 'lib', 'rules'), ['.ts']).filter(
  (f) => !f.endsWith('.test.ts')
);
for (const file of ruleFiles) {
  const content = fs.readFileSync(file, 'utf8');
  for (const phrase of FORBIDDEN_CLAIMS) {
    if (content.includes(phrase)) {
      const rel = path.relative(ROOT, file).replace(/\\/g, '/');
      failures.push(`[Gate 5 · 금지 단정 표현] ${rel}: '${phrase}' 표현이 검출되었습니다.`);
    }
  }
}

if (failures.length > 0) {
  console.error('\n❌ [verify:legal] 법령 무결성 가드 검증 실패 (' + failures.length + '건):');
  for (const msg of failures) {
    console.error('  -', msg);
  }
  process.exit(1);
}

console.log('✅ [verify:legal] 5대 법령 무결성 가드(SSOT·추적매트릭스·50구역시드·법령감시커버리지·금지어) 전체 PASS');
