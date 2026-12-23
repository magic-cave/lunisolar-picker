import { autoUpdate, computePosition, flip, offset, type Placement, shift, size } from '@floating-ui/dom';
import { type CSSProperties, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const HIGH_DENSITY_PIXEL_RATIO = 1.5;
const MIN_POPOVER_SIZE_PIXELS = 160;
const POPOVER_OFFSET_PIXELS = 8;
const VIEWPORT_PADDING_PIXELS = 8;

const POPOVER_MIDDLEWARE = [
  offset(POPOVER_OFFSET_PIXELS),
  flip({ padding: VIEWPORT_PADDING_PIXELS }),
  shift({ padding: VIEWPORT_PADDING_PIXELS }),
  // Goal: 두 달 달력처럼 넓은 콘텐츠도 화면 밖으로 나가지 않게, 남은 폭·높이를 테마가 max-size로 쓰도록 넘김
  size({
    padding: VIEWPORT_PADDING_PIXELS,
    apply: ({ availableWidth, availableHeight, elements }) => {
      // Constraint: 기준 요소가 화면 끝에 걸리면 남은 크기가 0 이하로 오므로 쓸 수 있는 최소 크기를 둠
      const width = Math.max(availableWidth, MIN_POPOVER_SIZE_PIXELS);
      const height = Math.max(availableHeight, MIN_POPOVER_SIZE_PIXELS);
      elements.floating.style.setProperty('--lsp-popover-available-width', `${width}px`);
      elements.floating.style.setProperty('--lsp-popover-available-height', `${height}px`);
    },
  }),
];

export interface FloatingPositionOptions {
  readonly content: HTMLElement | null;
  readonly placement: Placement;
  readonly trigger: HTMLElement | null;
}

// Constraint: @floating-ui/react-dom의 useFloating은 이 팝오버가 안 쓰는 옵션까지 실어 DatePicker 용량 상한을 넘기므로 계산 엔진만 씀
export const useFloatingPosition = ({ content, placement, trigger }: FloatingPositionOptions): CSSProperties => {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useLayoutEffect(() => {
    if (!trigger || !content) return;
    let isMounted = true;
    const stop = autoUpdate(trigger, content, async () => {
      const next = await computePosition(trigger, content, {
        middleware: POPOVER_MIDDLEWARE,
        placement,
        strategy: 'fixed',
      });
      if (!isMounted) return;
      // Goal: 스크롤·크기 변화 때 한 프레임 늦게 따라가 떨려 보이지 않게 바로 그림
      flushSync(() => setPosition((previous) => (previous.x === next.x && previous.y === next.y ? previous : next)));
    });
    return () => {
      isMounted = false;
      stop();
    };
  }, [content, placement, trigger]);

  const base = { left: 0, position: 'fixed', top: 0 } as const;
  if (!content) return base;
  const pixelRatio = content.ownerDocument.defaultView?.devicePixelRatio || 1;
  const snap = (length: number): number => Math.round(length * pixelRatio) / pixelRatio;
  return {
    ...base,
    transform: `translate(${snap(position.x)}px, ${snap(position.y)}px)`,
    ...(pixelRatio >= HIGH_DENSITY_PIXEL_RATIO && { willChange: 'transform' }),
  };
};
