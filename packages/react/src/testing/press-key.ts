// Goal: 키 입력과 같은 틱에 다음 동작을 이어, 애니메이션이나 확정을 기다리는 중간 상태를 놓치지 않음
export const pressKey = (element: Element, key: string): void => {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
};
