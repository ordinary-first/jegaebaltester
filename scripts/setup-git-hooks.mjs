#!/usr/bin/env node
/**
 * 어느 컴퓨터·원격 환경에서 `npm install`을 실행해도
 * 저장소 버전관리 훅(.githooks)을 자동으로 활성화하는 크로스플랫폼 스크립트.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const gitDir = path.join(ROOT, '.git');
const hooksDir = path.join(ROOT, '.githooks');

if (!fs.existsSync(gitDir) || !fs.existsSync(hooksDir)) {
  process.exit(0);
}

try {
  execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
    cwd: ROOT,
    stdio: 'ignore',
  });

  if (process.platform !== 'win32') {
    for (const name of ['pre-commit', 'pre-push']) {
      const hookPath = path.join(hooksDir, name);
      if (fs.existsSync(hookPath)) {
        fs.chmodSync(hookPath, 0o755);
      }
    }
  }
  console.log('[setup-git-hooks] core.hooksPath=.githooks 활성화 완료');
} catch {
  // CI 또는 권한 제한 환경에서는 무시
}
