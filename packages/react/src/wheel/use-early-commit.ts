import { type RefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import { PART_ATTRIBUTE } from '../contract/data-attributes';
import { useLatestRef } from '../utilities/use-latest-ref';

const WHEEL_SELECTOR = `[${PART_ATTRIBUTE}="wheel"]`;

export type EarlyCommitListening = {
  readonly start: () => void;
  readonly stop: () => void;
};

export type EarlyCommitOptions = {
  readonly columnRef: RefObject<HTMLElement | null>;
  readonly onCommitRequest: () => void;
};

// Goal: 열이 멈추기 전에 확인 버튼을 누르거나 폼을 제출해도 앱이 향하던 값을 읽게 함
// Constraint: 문서의 캡처 단계라 React와 앱의 처리보다 먼저 불림. 열이 움직이는 동안만 붙임
export const useEarlyCommit = ({ columnRef, onCommitRequest }: EarlyCommitOptions): EarlyCommitListening => {
  const requestRef = useLatestRef(onCommitRequest);
  const detachRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    detachRef.current?.();
    // 의도적 변경: React ref 객체는 current 대입으로만 갱신됨
    detachRef.current = null;
  }, []);

  const start = useCallback(() => {
    const ownerDocument = columnRef.current?.ownerDocument;
    if (detachRef.current !== null || ownerDocument === undefined) return;
    const onClick = (event: MouseEvent): void => {
      if (columnRef.current === null || isOutsideClick(columnRef.current, event)) requestRef.current();
    };
    const onSubmit = (): void => requestRef.current();
    ownerDocument.addEventListener('click', onClick, true);
    ownerDocument.addEventListener('submit', onSubmit, true);
    // 의도적 변경: React ref 객체는 current 대입으로만 갱신됨
    detachRef.current = () => {
      ownerDocument.removeEventListener('click', onClick, true);
      ownerDocument.removeEventListener('submit', onSubmit, true);
    };
  }, [columnRef, requestRef]);

  useEffect(() => stop, [stop]);

  return useMemo(() => ({ start, stop }), [start, stop]);
};

// Constraint: 열에서 끌기 시작해 휠 밖에서 놓으면 브라우저가 둘의 공통 조상에 click을 보냄. 그 click이 관성을 끊지 않게 휠을 담은 요소도 밖으로 보지 않음
// Constraint: 문서 리스너에서 event.target은 shadow root 바깥 요소로 바뀌므로 실제로 누른 요소를 경로에서 읽음
const isOutsideClick = (column: HTMLElement, event: MouseEvent): boolean => {
  const target = event.composedPath()[0];
  if (!(target instanceof Node)) return true;
  const wheel = column.closest(WHEEL_SELECTOR) ?? column;
  return !wheel.contains(target) && !target.contains(column);
};
