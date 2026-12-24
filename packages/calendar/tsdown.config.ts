import { defineConfig } from 'tsdown';

const sharedOptions = {
  clean: true,
  dts: true,
  fixedExtension: false,
  format: 'esm',
  platform: 'neutral',
  sourcemap: true,
  target: 'es2022',
} as const;

// Constraint: 루트와 함께 빌드하면 루트가 여러 청크로 나뉘어 용량이 달라지므로 anniversary는 따로 빌드함. 루트는 묶지 않고 패키지 이름으로 가져와야 LunisolarPickerError가 두 벌이 되지 않음
export default defineConfig([
  { ...sharedOptions, entry: { index: 'src/index.ts', dangi: 'src/dangi/index.ts' } },
  {
    ...sharedOptions,
    entry: { anniversary: 'src/anniversary.ts' },
    deps: { neverBundle: ['@lunisolar-picker/calendar'] },
  },
]);
