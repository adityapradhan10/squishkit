import { useSyncExternalStore } from 'react';

/** The site's current theme (from <html data-theme>), updated when the theme toggle changes it. */
export function useDarkTheme(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const observer = new MutationObserver(onChange);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      return () => observer.disconnect();
    },
    () => document.documentElement.dataset.theme === 'dark',
    () => false,
  );
}
