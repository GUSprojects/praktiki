(() => {
  const root = new URL('../', document.currentScript.src);
  const status = document.querySelector('#offline-status');
  const help = document.querySelector('#install-help');
  const button = document.querySelector('#install-app');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const say = text => { if (status) status.textContent = text; };
  if (help) {
    if (standalone) help.hidden = true;
    const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const android = /Android/.test(navigator.userAgent);
    document.querySelector('#apple').hidden = android;
    document.querySelector('#android').hidden = apple;
    if (apple) document.querySelector('#apple').open = true;
    if (android) document.querySelector('#android').open = true;
  }
  if (!window.isSecureContext || !('serviceWorker' in navigator) || root.protocol === 'file:') {
    say('Чтобы включить работу без сети, открой сайт по защищённой ссылке в Safari или Chrome.');
    if (help) help.hidden = true;
    return;
  }
  if (button && !standalone) {
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      button.hidden = false;
      button.onclick = async () => {
        button.hidden = true;
        await event.prompt();
      };
    });
    window.addEventListener('appinstalled', () => { help.hidden = true; });
  }
  navigator.serviceWorker.register(new URL('sw.js',root), {updateViaCache:'none'})
    .then(() => navigator.serviceWorker.ready)
    .then(() => say('Можно пользоваться без интернета. Для перехода к исследованиям нужна сеть.'))
    .catch(() => say('Не удалось сохранить приложение для работы без сети. Проверь подключение и обнови страницу.'));
})();
