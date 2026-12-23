// Goal: 앞 동작과 같은 틱에 누름. userEvent의 클릭은 브라우저를 오가는 사이 휠이 멈춰 버려 멈추기 전 상태를 검증할 수 없음
export const clickNow = (element: Element): void => {
  if (!(element instanceof HTMLElement)) throw new Error('only an HTML element can be clicked');
  element.click();
};
