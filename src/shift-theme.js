/*
 * Тема на странице «Интерактивной смены» (собирается в shift-theme.js).
 * Открытая отдельно страница просто переключается. Внутри презентации (shift.html?embed=1)
 * страница ещё и сообщает о смене презентации, а смену в презентации повторяет у себя.
 */
import { createTheme } from './ui/theme.js';

const embedded = window.parent !== window && /[?&]embed\b/.test(location.search);
const theme = createTheme({ followStorage: !embedded });

if (embedded) {
  const host = window.parent;
  /* Пересылаем только смену кнопкой: смену по системе или из другой вкладки презентация видит сама. */
  theme.onChange((t, source) => {
    if (source === 'user') host.postMessage({ from: 'profigram-shift', type: 'theme', theme: t }, '*');
  });
  addEventListener('message', (event) => {
    if (event.source !== host) return;
    const data = event.data;
    if (!data || data.from !== 'profigram' || data.type !== 'theme') return;
    theme.set(data.theme, { remember: false, source: 'host' });
  });
}
