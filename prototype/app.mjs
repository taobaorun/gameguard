import { createDemoState, evaluateApp, remainingMinutes, shouldShowReminder, validateReminder } from './model.mjs';
import { showReminder } from './reminder.mjs';

// Public demo constant. Production authentication MUST NOT be implemented this way.
const DEMO_PIN = '246810';
const state = createDemoState();
let view = 'home';
let role = 'parent';
let pendingAction = null;
let toastTimer;
let childResult = '';
const appRoot = document.querySelector('#app');
const dialog = document.querySelector('#authDialog');
const pin = document.querySelector('#parentPin');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const remaining = () => remainingMinutes(state.rules, state.usedMinutes, state.extraMinutes);
const managed = () => state.mode === 'managed' && !state.released;
const active = () => managed() && state.protection;
const appIcon = app => `<span class="app-icon ${app.color}" aria-hidden="true">${app.symbol}</span>`;
const button = (action, text, classes = 'primary', attrs = '') => `<button type="button" class="button ${classes}" data-action="${action}" ${attrs}>${text}</button>`;

function toast(message) {
  const element = document.querySelector('#toast');
  clearTimeout(toastTimer);
  element.textContent = message;
  element.classList.add('visible');
  toastTimer = setTimeout(() => element.classList.remove('visible'), 3800);
}

function addEvent(title, detail = '家长认证通过 · 演示操作') {
  state.events.unshift({ time: state.time, title, detail });
  state.events = state.events.slice(0, 10);
}

function authorize(description, action) {
  pendingAction = action;
  document.querySelector('#authDescription').textContent = description;
  document.querySelector('#authError').textContent = '';
  pin.value = '';
  dialog.showModal();
  pin.focus();
}

function warning() {
  if (state.released) return '<div class="warning-strip">已解除管理（模拟）。现在没有任何强制管控。</div>';
  if (!state.protection) return '<div class="warning-strip">保护已暂停（模拟），当前不会限制应用。请在安全页手动恢复。</div>';
  if (!managed()) return '<div class="warning-strip">普通模式：规则仅作约定展示，不能强制拦截、限制安装或阻止卸载。</div>';
  return '';
}

function heading(title, subtitle) {
  return `<h2 class="page-heading" tabindex="-1">${title}</h2><p class="subtitle">${subtitle}</p>`;
}

function quotaCard(child = false) {
  const percent = Math.min(100, state.usedMinutes / (state.rules.dailyMinutes + state.extraMinutes) * 100);
  return `<section class="quota-card" aria-label="今日游戏额度">
    <div class="quota-top"><span>${child ? '今天，还可以玩' : '今日游戏剩余额度'}</span><span class="tiny-label">${state.rules.playStart}–${state.rules.playEnd}</span></div>
    <div class="quota-body"><div><span class="quota-number">${remaining()}</span><span class="quota-unit">分钟</span><p class="quota-hint">已用 ${state.usedMinutes} / ${state.rules.dailyMinutes + state.extraMinutes} 分钟${state.extraMinutes ? ` · 含加时 ${state.extraMinutes} 分钟` : ''}</p></div>
    <div class="quota-ring" style="--progress:${percent * 3.6}deg"><div>${icon('leaf')}<small>适度使用</small></div></div></div>
    <div class="quota-footer"><span>${icon('clock')} ${child ? '时间到了，就去发现真实世界' : '每一个好习惯，都值得守护'}</span>
    <button type="button" data-action="${child ? 'request-time' : 'grant-time'}">${icon('plus')}${child ? '申请加时' : '加时 15 分钟'}</button></div>
  </section>`;
}

function requestCard() {
  let html = '';
  if (state.installRequest === 'pending') {
    html += `<div class="request-card"><span class="app-icon violet" aria-hidden="true">▧</span><div class="request-content"><strong>像素派对</strong><small>想安装一款新游戏<br>孩子在守护应用中主动申请 · 模拟</small></div><div class="request-actions"><button type="button" class="small-button" data-action="approve-install">允许安装</button><button type="button" class="small-button reject" data-action="reject-install">暂不允许</button></div></div>`;
  }
  if (state.timeRequest) {
    html += `<div class="request-card" style="margin-top:9px"><span class="tile-icon">${icon('clock')}</span><div class="request-content"><strong>想再玩 15 分钟</strong><small>加时不延长可玩时段</small></div><div class="request-actions"><button type="button" class="small-button" data-action="approve-time">同意加时</button><button type="button" class="small-button reject" data-action="reject-time">暂不加时</button></div></div>`;
  }
  return html || `<div class="surface no-margin"><p class="request-empty">没有待处理的申请。${state.installRequest === 'approved' ? '像素派对的安装许可已通过（模拟），尚未执行真实安装。' : '孩子可以在守护应用中发起申请。'}</p></div>`;
}

function timeline() {
  return `<div class="timeline">${state.events.slice(0, 3).map(event => `<div class="timeline-item"><span class="timeline-time">${escape(event.time)}</span><div class="timeline-line"><strong>${escape(event.title)}</strong><small>${escape(event.detail)}</small></div></div>`).join('')}</div>`;
}

function homePage() {
  const count = (state.installRequest === 'pending' ? 1 : 0) + (state.timeRequest ? 1 : 0);
  return `<p class="greeting">晚上好，今天也一起慢慢长大</p>${heading('小小约定，大大世界', '小宇的手机 · 本机家长管理')}
    <div class="status-pill"><span class="dot"></span>${active() ? '受管保护场景 · 仅模拟' : '强制保护未启用'}</div>${warning()}${quotaCard()}
    <div class="quick-grid"><button type="button" class="quick-card" data-nav="apps"><span class="tile-icon">${icon('grid')}</span><span><strong>应用管理</strong><small>${state.apps.filter(app => app.game).length} 款演示游戏</small></span></button><button type="button" class="quick-card" data-nav="rules"><span class="tile-icon">${icon('moon')}</span><span><strong>作息约定</strong><small>${state.rules.sleepStart} 进入休息时间</small></span></button></div>
    <div class="section-heading"><h3>等待家长确认 ${count ? `<span class="count-badge">${count}</span>` : ''}</h3><span class="subtitle">每个决定都认真对待</span></div>${requestCard()}
    <div class="section-heading"><h3>今天的小足迹</h3><span class="subtitle">虚构数据</span></div>${timeline()}`;
}

function appsPage() {
  return `${heading('每个应用，各有边界', '学习与游戏，使用不同的约定')}${warning()}
    <div class="legend"><span>限时 · 共享游戏额度</span><span>允许 · 不计入额度</span><span>禁止 · 不可打开</span></div>
    <section class="surface">${state.apps.map(app => `<div class="app-row">${appIcon(app)}<div class="app-detail"><strong>${app.name}</strong><small>${app.caption}</small><span class="app-usage">今日使用 ${app.minutes} 分钟 · 演示</span></div>${app.essential ? '<span class="tag">始终允许</span>' : `<select data-app-rule="${app.id}" aria-label="${app.name}的使用规则"><option value="allow" ${app.mode === 'allow' ? 'selected' : ''}>始终允许</option><option value="limited" ${app.mode === 'limited' ? 'selected' : ''}>计入限时</option><option value="block" ${app.mode === 'block' ? 'selected' : ''}>禁止使用</option></select>`}</div>`).join('')}</section>
    <div class="surface"><h3>关键功能始终保留</h3><p>电话与紧急呼叫不能因游戏额度而被禁用。真实实现需要按系统组件与入口逐项验证，不能只依赖一个“电话”应用名称。</p></div>
    <p class="auth-note">修改应用规则需要家长密码。本页使用虚构应用，不会扫描你的设备。</p>`;
}

function rulesPage() {
  const rules = state.rules;
  return `${heading('把约定，安排好', '留给游戏一点时间，也留给生活一些空白')}${warning()}
    <form id="ruleForm"><section class="surface"><h3>每日游戏总额度</h3><label for="dailyMinutes" class="field-label">所有限时应用共享</label><div class="budget-value"><output id="budgetOutput" for="dailyMinutes">${rules.dailyMinutes}</output><small>分钟 / 天</small></div><input id="dailyMinutes" name="dailyMinutes" type="range" min="15" max="180" step="15" value="${rules.dailyMinutes}"><div class="range-labels"><span>15 分钟</span><span>180 分钟</span></div></section>
    <section class="surface"><h3>每天的可玩时间</h3><div class="time-pair"><input type="time" name="playStart" aria-label="可玩开始时间" value="${rules.playStart}" required><span>至</span><input type="time" name="playEnd" aria-label="可玩结束时间" value="${rules.playEnd}" required></div><p class="field-caption">只有这个时段内，孩子才可使用限时应用。加时不会延长时段。</p></section>
    <section class="surface"><h3>休息时间，不被打扰</h3><div class="time-pair"><input type="time" name="sleepStart" aria-label="休息开始时间" value="${rules.sleepStart}" required><span>至</span><input type="time" name="sleepEnd" aria-label="休息结束时间" value="${rules.sleepEnd}" required></div><p class="field-caption">休息限制优先于可玩时间，支持跨午夜。学习及关键例外不受游戏限制。</p></section>
    <section class="surface"><h3>新应用，先和家长商量</h3><p>设计采用安装白名单：只允许已批准的应用身份。普通模式无法阻止安装，受管模式仍需验证权限和具体安装入口。</p></section>
    <section class="surface reminder-settings"><h3>✦ 愿望提醒 · 全屏暂停一下</h3><p>受限应用在禁止、超时或非可玩时段被打开时，展示孩子和家长一起写下的提醒。它不是惩罚，也不判断孩子是否“偷偷”使用。</p>
    <label class="setting-toggle"><input type="checkbox" name="reminderEnabled" ${state.reminder.enabled ? 'checked' : ''}>启用全屏愿望提醒（受管模式模拟）</label>
    <label class="field-label" for="reminderHeadline">提醒标题 · 最多 80 字符</label><textarea id="reminderHeadline" name="reminderHeadline" maxlength="80" required>${escape(state.reminder.headline)}</textarea>
    <label class="field-label" for="reminderBody">温柔地说一句 · 最多 160 字符</label><textarea id="reminderBody" name="reminderBody" maxlength="160" required>${escape(state.reminder.message)}</textarea>
    ${button('preview-reminder', '预览已保存的全屏提醒', 'secondary full')}
    <p class="field-caption">关闭提醒不解锁应用。正常可玩、始终允许、关键功能不触发。普通模式不自动展示。全屏呈现还需单独验证鸿蒙授权。</p></section>
    <button type="submit" class="button primary full">${icon('lock')}保存约定 · 家长确认</button><p class="auth-note">原型每天使用相同额度。工作日 / 周末独立配置属于原生版设计。</p></form>`;
}

function securityPage() {
  const items = [
    ['lock', '卸载保护', managed() ? '候选系统策略，尚未真机验证' : '普通应用无法保证不可卸载'],
    ['shield', '防强停与防清数据', '独立于防卸载，需要分别验证'],
    ['grid', '应用运行 / 安装策略', '依赖正式管理授权与系统执行'],
    ['clock', '计时与后台调度', '不能以普通后台任务冒充永驻']
  ];
  return `${heading('守护，也需要边界', '真实能力状态，比一个绿色开关更重要')}${warning()}
    <div class="safety-hero"><div class="safety-shield">${icon('shield')}</div><h3>${state.released ? '已解除管理 · 模拟' : active() ? '受管保护场景演示' : '当前没有强制保护'}</h3><p>这是界面与流程验证<br>真实鸿蒙系统权限尚未申请、未验证</p></div>
    <section class="surface no-margin">${items.map(([glyph, title, description]) => `<div class="capability-row">${icon(glyph)}<div><strong>${title}</strong><small>${description}</small></div><span class="capability-status">${managed() ? '待核验' : '不支持'}</span></div>`).join('')}</section>
    <div class="surface"><h3>家长密码，不是系统权限</h3><p>只有密码正确才允许修改本应用规则；能否阻止系统卸载/停用，还需要平台批准的设备管理能力。不得承诺刷机、Recovery 也不能移除。</p></div>
    <div class="safety-actions">${button('toggle-protection', state.protection ? '暂停保护' : '恢复保护', 'secondary', state.released ? 'disabled' : '')}${button('release', '解除设备管理', 'outline-danger', state.released ? 'disabled' : '')}</div>
    <div class="privacy-note">${icon('leaf')}<span>只关心应用和时间，不查看聊天、不录屏、不录音。原生版默认本地保存，儿童与监护人均应被明确告知。</span></div>
    <p class="auth-note">演示为手动恢复，不存在后台自动恢复。解除管理需密码确认，真实版还需移除策略并验证成功。</p>`;
}

function childPage() {
  return `<div class="child-top"><div class="child-illustration">${icon('leaf')}</div>${heading('嗨，小宇', '玩得开心，也别忘记看看窗外。<br>这是你和家长一起定下的小约定。')}</div>${warning()}${quotaCard(true)}
    <div class="section-heading"><h3>试试打开一个应用</h3><span class="subtitle">不会启动真实应用</span></div><div class="child-apps">${state.apps.map(app => `<button type="button" class="child-app" data-action="open-app" data-id="${app.id}">${appIcon(app)}${app.name}</button>`).join('')}</div>
    ${childResult}
    <div class="sim-controls"><label for="simulationTime">演示时刻（不是系统时间）</label><input id="simulationTime" type="time" value="${state.time}"></div>
    <div class="child-actions">${button('consume', '模拟再玩 5 分钟', 'secondary full')}${button('request-install', '申请安装新游戏', 'secondary full')}</div>
    <div class="surface"><h3>有想法，可以和家长说</h3><p>${state.timeRequest ? '你的加时申请已提交，等待家长确认。' : '额度用完了可以申请加时；申请不代表自动获得许可。'}${state.installRequest === 'approved' ? ' 安装申请已通过（模拟）。' : state.installRequest === 'rejected' ? ' 家长暂未同意安装新游戏。' : ''}</p></div>
    <button type="button" class="text-button full" data-action="try-uninstall">模拟系统卸载尝试 ${icon('arrow')}</button><p class="child-note">电话与紧急呼叫始终可用。<br>普通模式的约定不会变成系统级阻断。</p>`;
}

function render() {
  const pages = { home: homePage, apps: appsPage, rules: rulesPage, security: securityPage };
  appRoot.innerHTML = `<header class="app-header"><div class="wordmark">${icon('leaf')}青芽守护</div><div class="header-right"><span class="device-tag">${role === 'parent' ? '家长管理 · 演示' : '我的小约定'}</span><span class="avatar">宇</span></div></header>
    <main class="screen">${role === 'child' ? childPage() : pages[view]()}</main>
    ${role === 'parent' ? `<nav class="bottom-nav" aria-label="家长功能">${[['home', 'home', '总览'], ['apps', 'grid', '应用'], ['rules', 'sliders', '规则'], ['security', 'shield', '安全']].map(([id, glyph, label]) => `<button type="button" class="${view === id ? 'active' : ''}" data-nav="${id}" ${view === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></button>`).join('')}</nav>` : ''}`;
  document.querySelector('#statusTime').textContent = state.time;
}

function mutate(description, action, message) {
  authorize(description, () => {
    action();
    childResult = '';
    render();
    toast(message);
  });
}

function switchRole(next) {
  role = next;
  document.querySelectorAll('[data-role]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.role === role)));
  childResult = '';
  render();
}

function openReminder(app, decision, preview = false) {
  showReminder({
    app, decision, preview, settings: state.reminder, time: state.time,
    onRequest: () => actions['request-time'](),
    onEdit: () => { view = 'rules'; switchRole('parent'); }
  });
}

const actions = {
  'preview-reminder': () => openReminder(state.apps[0], {
    allowed: false, code: 'outside-window', reason: '示例：现在不是约定的游戏时间'
  }, true),
  'grant-time': () => mutate('为今天增加 15 分钟游戏额度。不延长可玩时段，不解除禁止应用。', () => {
    state.extraMinutes += 15;
    addEvent('家长增加了 15 分钟额度');
  }, '已增加今天的演示额度'),
  'approve-time': () => mutate('同意孩子的加时申请，增加 15 分钟当天额度。', () => {
    state.extraMinutes += 15; state.timeRequest = false;
    addEvent('同意了 15 分钟加时申请');
  }, '已同意加时（模拟）'),
  'reject-time': () => mutate('暂不批准本次加时申请。', () => {
    state.timeRequest = false; addEvent('暂未同意加时申请');
  }, '申请已处理'),
  'approve-install': () => mutate('批准「像素派对」的安装许可。这不会自动安装真实应用，也不会授予无限使用时间。', () => {
    state.installRequest = 'approved'; addEvent('批准像素派对安装许可', '模拟许可 · 未执行真实安装');
  }, '安装许可已通过（模拟），未执行安装'),
  'reject-install': () => mutate('暂不允许安装「像素派对」。', () => {
    state.installRequest = 'rejected'; addEvent('暂未批准像素派对安装');
  }, '已暂不允许安装（模拟）'),
  'toggle-protection': () => {
    if (state.released) return;
    mutate(state.protection ? '暂停后，当前约定不再限制应用，但不解除设备管理或卸载保护。本原型需要手动恢复，没有自动恢复定时器。' : '恢复已设置的使用约定。网页中仅模拟恢复，不执行系统策略。', () => {
      state.protection = !state.protection;
      addEvent(state.protection ? '恢复了保护（模拟）' : '暂停了保护（模拟）');
    }, '演示保护状态已更新');
  },
  'release': () => {
    if (state.released) return;
    mutate('确认解除设备管理？解除后不再限制游戏，也不再提供卸载保护。真实版只有在系统策略移除并验证后才算成功。', () => {
      state.protection = false; state.released = true; state.mode = 'regular';
      document.querySelector('#demoMode').value = 'regular';
      addEvent('已解除设备管理（模拟）');
    }, '已解除演示管理，未操作真实设备');
  },
  'request-time': () => {
    if (state.timeRequest) return toast('已经申请过了，等家长确认一下吧');
    state.timeRequest = true; render(); toast('申请已提交，等待家长在本机确认');
  },
  'request-install': () => {
    if (state.installRequest === 'pending') return toast('像素派对已有待处理申请');
    if (state.installRequest === 'approved') return toast('安装许可已批准（模拟），未执行真实安装');
    state.installRequest = 'pending'; render(); toast('已申请安装像素派对（模拟）');
  },
  'open-app': target => {
    const app = state.apps.find(app => app.id === target.dataset.id);
    const decision = evaluateApp(app, state.rules, state);
    const title = !managed() ? '普通模式，无法强制拦截' : !state.protection ? '保护已暂停' : decision.allowed ? '模拟允许打开' : '模拟拒绝打开';
    childResult = `<div class="inline-result ${decision.allowed ? '' : 'denied'}" role="status"><strong>${title} · ${app.name}</strong><br>${escape(decision.reason)}${!managed() ? '<br>这只是规则判断，不会阻止真实应用运行。' : '<br>仅演示系统策略预期结果，未启动真实应用。'}</div>`;
    if (!decision.allowed && active()) addEvent(`触发${app.name}的使用限制`, `${decision.reason} · 模拟，不判断使用动机`);
    render();
    if (shouldShowReminder(decision, state)) {
      appRoot.querySelector(`[data-action="open-app"][data-id="${app.id}"]`)?.focus({ preventScroll: true });
      openReminder(app, decision);
    }
  },
  'consume': () => {
    // Explicit simulation, not foreground monitoring. No use is charged outside a valid play window.
    const selected = state.apps.find(app => app.mode === 'limited' && app.game);
    if (!selected) return toast('没有限时游戏，无法进行这项额度演示');
    const decision = evaluateApp(selected, state.rules, state);
    if (!state.protection || !decision.allowed) return toast(`没有计入额度：${decision.reason}`);
    const consumed = Math.min(5, remaining());
    state.usedMinutes += consumed; selected.minutes += consumed;
    addEvent(`模拟使用${selected.name} ${consumed} 分钟`, '手动推进演示用时 · 并非真实采集');
    childResult = ''; render(); toast(`已模拟计入 ${consumed} 分钟${remaining() === 0 ? '，今日额度已用完' : ''}`);
  },
  'try-uninstall': () => toast(managed() ? '受管模式预期：由系统拒绝卸载；暂停游戏限制不解除管理。仅模拟，能力未验证' : '普通模式或已解除管理：不能承诺阻止系统卸载')
};

document.addEventListener('click', event => {
  const roleButton = event.target.closest('[data-role]');
  if (roleButton) {
    switchRole(roleButton.dataset.role); return;
  }
  const nav = event.target.closest('[data-nav]');
  if (nav) {
    view = nav.dataset.nav; render();
    appRoot.querySelector('.page-heading')?.focus({ preventScroll: true }); return;
  }
  const action = event.target.closest('[data-action]');
  if (action && !action.disabled) actions[action.dataset.action]?.(action);
});

document.addEventListener('change', event => {
  if (event.target.id === 'demoMode') {
    state.mode = event.target.value;
    if (state.mode === 'managed') { state.released = false; state.protection = true; }
    childResult = ''; render(); toast('已切换原型权限条件，未改变真实设备权限');
  }
  if (event.target.id === 'simulationTime') {
    state.time = event.target.value || '19:08'; childResult = ''; render();
  }
  if (event.target.matches('[data-app-rule]')) {
    const app = state.apps.find(app => app.id === event.target.dataset.appRule);
    const next = event.target.value;
    event.target.value = app.mode;
    mutate(`修改「${app.name}」的使用规则。历史已计入的游戏额度不会被清零。`, () => {
      app.mode = next; addEvent(`修改了${app.name}的使用规则`);
    }, '已更新演示规则，未调用系统接口');
  }
});

document.addEventListener('input', event => {
  if (event.target.id === 'dailyMinutes') document.querySelector('#budgetOutput').textContent = event.target.value;
});

document.querySelector('#authForm').addEventListener('submit', event => {
  event.preventDefault();
  if (pin.value !== DEMO_PIN) {
    document.querySelector('#authError').textContent = '密码不正确，本次操作未执行。';
    pin.value = ''; pin.focus(); return;
  }
  const action = pendingAction;
  pendingAction = null;
  dialog.close(); pin.value = '';
  action?.();
});
document.querySelector('#cancelAuth').addEventListener('click', () => { pendingAction = null; pin.value = ''; dialog.close(); });
dialog.addEventListener('cancel', () => { pendingAction = null; pin.value = ''; });

document.addEventListener('submit', event => {
  if (event.target.id !== 'ruleForm') return;
  event.preventDefault();
  const data = new FormData(event.target);
  const next = {
    dailyMinutes: Number(data.get('dailyMinutes')),
    playStart: data.get('playStart'), playEnd: data.get('playEnd'),
    sleepStart: data.get('sleepStart'), sleepEnd: data.get('sleepEnd')
  };
  if (next.playStart === next.playEnd || next.sleepStart === next.sleepEnd) return toast('开始与结束时间不能相同');
  let nextReminder;
  try {
    nextReminder = validateReminder({
      enabled: data.has('reminderEnabled'),
      headline: data.get('reminderHeadline'), message: data.get('reminderBody')
    });
  } catch (error) { return toast(error.message); }
  mutate('保存每日额度、作息时间与愿望提醒文案。已用时间不会清零，关闭提醒不解除游戏限制。', () => {
    state.rules = next; state.reminder = nextReminder;
    addEvent('更新了使用约定与愿望提醒');
  }, '约定已保存（模拟），未下发真实系统策略');
});

render();
if (new URLSearchParams(location.search).get('demo') === 'reminder') {
  switchRole('child');
  actions['preview-reminder']();
}
