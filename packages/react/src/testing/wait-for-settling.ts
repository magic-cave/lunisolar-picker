// Constraint: 마우스 휠 대기(120ms)·숫자 입력 대기(300ms)와 스냅(220ms)을 더한 시간보다 넉넉함
const SETTLING_MILLISECONDS = 700;

// Goal: 휠이 멈출 시간이 지난 뒤에도 값이 한 번 더 알려지지 않는지 확인함
export const waitForSettling = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, SETTLING_MILLISECONDS));
