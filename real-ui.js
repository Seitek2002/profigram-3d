'use strict';

{
  const allChoices = [...document.querySelectorAll('[data-screen]')];
  const offline = location.protocol === 'file:';
  const published = 'https://profigram-crm.twincode.chatgpt.site/real-ui/index.html';

  if (offline) {
    for (const link of allChoices) link.href = `${published}${new URL(link.href).hash}`;
  }

  for (const stand of document.querySelectorAll('[data-stand]')) {
    const frame = stand.querySelector('iframe');
    const choices = [...stand.querySelectorAll('[data-screen]')];
    const fullScreen = stand.querySelector('[data-stand-open]');
    fullScreen.href = choices[0].href;

    function selectScreen(choice) {
      for (const link of choices) {
        if (link === choice) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
      frame.title = `Profigram CRM: ${choice.textContent}`;
      fullScreen.href = choice.href;
    }

    function loadScreen(choice) {
      const url = new URL(choice.href);
      // Start a fresh workspace when switching the presentation tabs.
      url.searchParams.set('screen', choice.dataset.screen.slice(1));
      frame.src = url.href;
    }

    if (offline) {
      stand.querySelector('[data-stand-offline]').hidden = false;
      continue;
    }

    frame.hidden = false;
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        if (!frame.hasAttribute('src')) loadScreen(choices[0]);
        observer.disconnect();
      }, { rootMargin: '180px' });
      observer.observe(frame);
    } else {
      loadScreen(choices[0]);
    }
    for (const link of choices) {
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (frame.contentWindow.location.hash.slice(1).split('?')[0] === link.dataset.screen) return;
        selectScreen(link);
        loadScreen(link);
      });
    }
    window.addEventListener('message', (event) => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.type !== 'profigram-screen') return;
      const currentHash = frame.contentWindow.location.hash;
      const currentPath = currentHash.slice(1).split('?')[0];
      if (currentPath !== event.data.path) return;
      const choice = choices.find((link) => link.dataset.screen === currentPath);
      if (choice) {
        selectScreen(choice);
        if (currentHash.includes('?')) {
          const screen = new URL(choice.href);
          screen.hash = currentHash;
          fullScreen.href = screen.href;
        }
      } else {
        for (const link of choices) link.removeAttribute('aria-current');
        fullScreen.href = frame.contentWindow.location.href;
      }
    });
  }
}
