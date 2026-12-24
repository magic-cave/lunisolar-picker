import { defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// Goal: 패키지를 빌드하지 않아도 소스를 바로 쓰게 `@lunisolar-picker/source` 조건을 맨 앞에 둠 (packages/core와 같음)
export default defineConfig({
  ssr: { resolve: { conditions: ['@lunisolar-picker/source', ...defaultServerConditions] } },
  test: { include: ['src/**/*.test.ts'] },
});
