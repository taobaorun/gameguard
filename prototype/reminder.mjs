// In-device visual simulation only. This never opens an OS overlay or changes policy.
const overlay = document.querySelector('#reminderOverlay');
const inactiveSelectors = ['.presentation', '#app', '.status-bar', '.prototype-ribbon', '.home-indicator', '.device-caption'];
let previousFocus;
let currentOptions;
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

const villa = `<svg class="dream-villa" viewBox="0 0 360 250" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="villaGlow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e9dc9d" stop-opacity=".16"/><stop offset="1" stop-color="#e9dc9d" stop-opacity="0"/></linearGradient>
    <linearGradient id="villaPool" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#71b5a6"/><stop offset="1" stop-color="#367b73"/></linearGradient>
  </defs>
  <circle cx="268" cy="51" r="24" fill="#e8dca4"/><circle cx="268" cy="51" r="43" fill="url(#villaGlow)"/>
  <g fill="#c8d7bb"><circle cx="70" cy="27" r="1.5"/><circle cx="156" cy="17" r="1"/><circle cx="318" cy="84" r="1"/><circle cx="219" cy="35" r="1"/><path d="m104 57 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z"/></g>
  <path d="M4 168 77 109l42 30 47-55 84 64 49-30 57 51v55H4Z" fill="#24483e"/>
  <path d="M0 190q83-48 160-17t200 4v73H0Z" fill="#315447"/>
  <ellipse cx="179" cy="219" rx="153" ry="24" fill="#0d2825" opacity=".38"/>
  <path d="m60 195 162-22 90 35-156 33Z" fill="#809477"/>
  <path d="m77 185 91-38 116 26-94 41Z" fill="#a4b297"/>
  <path d="m101 124 84-22v84l-84 23Z" fill="#e6e4c8"/>
  <path d="m185 102 85 27v78l-85-21Z" fill="#b1c3a4"/>
  <path d="m95 119 89-25 94 30-91 26Z" fill="#f2ecd5"/>
  <path d="m95 119 92 25v7l-92-25Z" fill="#ccd5b8"/>
  <path d="m187 144 91-20v7l-91 20Z" fill="#8fa68a"/>
  <path d="m111 140 27-8v24l-27 8ZM147 130l26-7v24l-26 7Z" fill="#f4d896"/>
  <path d="m111 172 27-8v27l-27 8ZM147 161l26-7v37l-26 7Z" fill="#386053"/>
  <path d="m199 151 50 14v28l-50-14Z" fill="#f2d79c"/>
  <path d="M214 155v28m18-23v28m-112-51v23m35-32v24" stroke="#b5bd9c" stroke-width="2"/>
  <path d="m192 92 22-6 33 10-23 7Z" fill="#f2ecd5"/><path d="m192 92 32 11v26l-32-10Z" fill="#c6d2b1"/><path d="m224 103 23-7v26l-23 7Z" fill="#8faa91"/>
  <path d="m84 217 53-13 66 17-54 13Z" fill="#d3d9bb"/><path d="m92 217 45-10 57 14-45 10Z" fill="url(#villaPool)"/><path d="m111 217 30-6m-12 13 34-8" stroke="#bee0c4" opacity=".5"/>
  <g stroke="#8ca78b" stroke-width="3"><path d="M49 190v-47m253 50v-41"/></g>
  <g fill="#688563"><path d="m31 168 18-55 18 55Z"/><path d="m33 153 16-46 16 46Z"/><path d="m285 172 17-48 17 48Z"/><path d="m288 156 14-39 14 39Z"/></g>
  <path d="m235 211 29 11m-19-14 29 11" stroke="#a9b698" stroke-width="2"/>
</svg>`;

export function reminderIsOpen() { return !overlay.hidden; }

export function closeReminder() {
  overlay.hidden = true;
  overlay.innerHTML = '';
  currentOptions = null;
  for (const selector of inactiveSelectors) document.querySelector(selector).inert = false;
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
}

export function showReminder(options) {
  previousFocus = document.activeElement;
  currentOptions = options;
  const { app, decision, settings, time, preview = false } = options;
  overlay.innerHTML = `<div class="reminder-status"><span>${escape(time)}</span><span>青芽守护 · ${preview ? '手动预览' : '触发模拟'}</span><span>▮▮▮ ▰</span></div>
    <div class="reminder-topline"><span class="reminder-brand">✦ 愿望提醒</span><span>NOT NOW, BUT ONE DAY.</span></div>
    <div class="reminder-content">
      <div class="reminder-app"><span class="dot"></span>${escape(app.name)} · 先暂停一下</div>
      ${villa}
      <div class="reminder-eyebrow">把喜欢的未来，留给更好的自己</div>
      <h2 id="reminderTitle" tabindex="-1">${escape(settings.headline)}</h2>
      <p id="reminderMessage">${escape(settings.message)}</p>
      <div class="reminder-reason" id="reminderReason"><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg><span>${escape(decision.reason)}</span></div>
    </div>
    <div class="reminder-bottom">
      <button type="button" class="button reminder-return" data-reminder-action="return">好，先做更重要的事 <span aria-hidden="true">↗</span></button>
      <button type="button" class="button reminder-request" data-reminder-action="request">${preview ? '返回设置，写下我们的约定' : '有特殊情况？和家长商量'}</button>
      <p>关闭提醒不会解锁受限应用 · 电话与紧急呼叫不受限</p>
      <small>网页内全屏演示，未覆盖或拦截真实应用</small>
      <div class="reminder-home"></div>
    </div>`;
  overlay.hidden = false;
  for (const selector of inactiveSelectors) document.querySelector(selector).inert = true;
  document.querySelector('.device').scrollIntoView({ block: 'start', behavior: 'instant' });
  overlay.querySelector('h2').focus({ preventScroll: true });
}

overlay.addEventListener('click', event => {
  const button = event.target.closest('[data-reminder-action]');
  if (!button) return;
  const options = currentOptions;
  closeReminder();
  if (button.dataset.reminderAction === 'request') {
    if (options.preview) options.onEdit?.();
    else options.onRequest?.();
  }
});

document.addEventListener('keydown', event => {
  if (!reminderIsOpen()) return;
  if (event.key === 'Escape') { event.preventDefault(); closeReminder(); }
  if (event.key === 'Tab') {
    const buttons = [...overlay.querySelectorAll('button')];
    const index = buttons.indexOf(document.activeElement);
    if (event.shiftKey && index <= 0) { event.preventDefault(); buttons.at(-1).focus(); }
    else if (!event.shiftKey && (index === -1 || index === buttons.length - 1)) { event.preventDefault(); buttons[0].focus(); }
  }
});
