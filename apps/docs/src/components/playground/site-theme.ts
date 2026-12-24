import { useSyncExternalStore } from 'react';
import type { Theme } from './playground-code';

const SITE_THEME_SELECT = 'starlight-theme-select select';

// Constraint: 팝오버와 시트는 body 끝에 그려져 html의 data-theme만 따름. 따로 상태를 두면 사이트의 테마 전환과 어긋나므로 사이트 테마 하나를 함께 읽고 바꿈
export const useSiteTheme = (): Theme => useSyncExternalStore(subscribeToSiteTheme, readSiteTheme);

// Side effect: 사이트의 테마 선택기를 거쳐 바꾸므로 머리줄의 표시와 저장된 설정도 함께 바뀜
export const changeSiteTheme = (theme: Theme): void => {
  const select = document.querySelector<HTMLSelectElement>(SITE_THEME_SELECT);
  if (select === null) {
    document.documentElement.dataset.theme = theme;
    return;
  }
  select.value = theme;
  select.dispatchEvent(new Event('change'));
};

const readSiteTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

const subscribeToSiteTheme = (onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};
