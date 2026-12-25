// Constraint: 실제 클립보드는 브라우저 권한이 필요해 paste 이벤트로 글만 넘김
export const dispatchPaste = (element: Element, text: string): void => {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
  element.dispatchEvent(event);
};
