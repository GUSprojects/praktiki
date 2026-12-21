(() => {
  const root = new URL('../', document.currentScript.src);
  const status = document.querySelector('#offline-status');
  const help = document.querySelector('#install-help');
  const button = document.querySelector('#install-app');
  if (button) {
    const mode = matchMedia('(display-mode: standalone)');
    const ua = navigator.userAgent;
    const apple = /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua);
    const telegram = /Telegram|\bTgWebView/i.test(ua) ||
      /(?:^|[?#&])tgWebApp(?:Platform|Version|Data)=/.test(location.search + location.hash);
    const entry = document.querySelector('#install-entry');
    const link = document.querySelector('#about .install-link');
    const note = document.querySelector('#telegram-note');
    document.querySelector('#telegram-steps').hidden = !telegram;
    note.hidden = !telegram;
    note.querySelector('span').textContent = apple ? 'Safari' : android ? 'Chrome' : 'Safari или Chrome';
    document.querySelector('#apple').hidden = android;
    document.querySelector('#android').hidden = apple;
    let pending, installed = false;
    function sync() {
      entry.hidden = link.hidden = installed || mode.matches || !!navigator.standalone;
      if (entry.hidden && help.open) help.close();
    }
    sync();
    mode.addEventListener?.('change', sync);
    window.addEventListener('pageshow', sync);
    window.addEventListener('appinstalled', () => {
      installed = true;
      pending = null;
      sync();
    });
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      pending = event;
    });
    link.onclick = () => help.showModal();
    button.onclick = async () => {
      if (!pending || telegram) return help.showModal();
      const request = pending;
      pending = null;
      button.disabled = true;
      try {
        await request.prompt();
      } catch {
        if (!entry.hidden) help.showModal();
      } finally {
        button.disabled = false;
      }
    };
  }
  const say = text => { if (status) status.textContent = text; };
  if (!window.isSecureContext || !('serviceWorker' in navigator) || root.protocol === 'file:') {
    say('Чтобы включить работу без сети, открой сайт по защищённой ссылке в Safari или Chrome.');

    return;
  }
  navigator.serviceWorker.register(new URL('sw.js',root), {updateViaCache:'none'})
    .then(() => navigator.serviceWorker.ready)
    .then(() => say('Можно пользоваться без интернета. Для перехода к исследованиям нужна сеть.'))
    .catch(() => say('Не удалось сохранить приложение для работы без сети. Проверь подключение и обнови страницу.'));
})();
