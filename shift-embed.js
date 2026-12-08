/*
 * «Интерактивная смена» внутри презентации. Презентация открывает эту страницу во фрейме
 * (shift.html?embed=1) прямо на мониторе регистратуры. Здесь:
 * — ссылки «Презентация» и новая кнопка «назад» возвращают камеру к макету без перезагрузки;
 * — переходы между сценариями не плодят записи в истории, так что «Назад» в браузере
 *   сразу возвращает к презентации;
 * — презентация может открыть нужный сценарий сообщением { type: 'route', hash }.
 * Открытая отдельно страница работает как раньше.
 */
(function () {
  if (window.parent === window || !/[?&]embed\b/.test(location.search)) return;

  var host = window.parent;
  var root = document.documentElement;
  root.classList.add('is-embed');

  function send(type, extra) {
    var message = { from: 'profigram-shift', type: type };
    if (extra) for (var key in extra) message[key] = extra[key];
    host.postMessage(message, '*');
  }

  /* Кнопка возврата в шапке: на телефоне ссылок навигации не видно, а логотип не очевиден. */
  var top = document.querySelector('.top');
  if (top) {
    var back = document.createElement('a');
    back.className = 'embed-back';
    back.href = './';
    back.title = 'Вернуться к презентации';
    back.setAttribute('aria-label', 'Вернуться к презентации');
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>';
    top.insertBefore(back, top.firstChild);
  }

  function isPresentation(a) {
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto|tel|javascript):/i.test(href)) return false;
    var url = new URL(a.href, location.href);
    var home = new URL('./', location.href);
    return url.protocol === home.protocol && url.host === home.host && (url.pathname === home.pathname || url.pathname === home.pathname + 'index.html');
  }

  function go(hash) {
    if (location.hash !== hash) {
      try {
        history.replaceState(history.state, '', location.pathname + location.search + hash);
      } catch (err) {
        location.hash = hash;
        return;
      }
    }
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }

  document.addEventListener(
    'click',
    function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var a = event.target.closest && event.target.closest('a[href]');
      if (!a) return;
      if (isPresentation(a)) {
        event.preventDefault();
        send('close');
        return;
      }
      var href = a.getAttribute('href');
      if (href.charAt(0) === '#') {
        if (href.length > 1) {
          event.preventDefault();
          go(href);
        }
        return;
      }
      /* Любая другая страница открывается вместо презентации целиком, а не внутри монитора. */
      if (!/^(mailto|tel):/i.test(href) && !a.target) a.target = '_top';
    },
    true,
  );

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (document.querySelector('dialog[open]')) return;
    send('close');
  });

  window.addEventListener('message', function (event) {
    if (event.source !== host) return;
    var data = event.data;
    if (!data || data.from !== 'profigram' || data.type !== 'route') return;
    if (data.hash) go(data.hash);
    else window.scrollTo(0, 0);
  });

  send('ready');
})();
