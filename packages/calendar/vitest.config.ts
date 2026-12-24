import { defaultServerConditions } from 'vite';
import { defineConfig } from 'vitest/config';

// Goal: anniversary 입구가 패키지 이름으로 가져오는 루트도 빌드 없이 소스로 쓰게 `@lunisolar-picker/source` 조건을 맨 앞에 둠
export default defineConfig({
  ssr: { resolve: { conditions: ['@lunisolar-picker/source', ...defaultServerConditions] } },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    setupFiles: ['./vitest.setup.ts'],
  },
});
