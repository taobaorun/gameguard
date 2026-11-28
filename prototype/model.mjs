/** Pure demonstration model. No device observation or system enforcement. */
export function timeToMinutes(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Invalid time');
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Start-inclusive, end-exclusive; equal boundaries mean an empty window. */
export function inWindow(time, start, end) {
  const now = timeToMinutes(time);
  const from = timeToMinutes(start);
  const to = timeToMinutes(end);
  if (from === to) return false;
  return from < to ? now >= from && now < to : now >= from || now < to;
}

export function remainingMinutes(rules, usedMinutes, extraMinutes = 0) {
  return Math.max(0, rules.dailyMinutes + extraMinutes - usedMinutes);
}

/** This returns a policy decision, NOT whether the OS has enforced it. */
export function evaluateApp(app, rules, context) {
  const remaining = remainingMinutes(rules, context.usedMinutes, context.extraMinutes);
  const result = (allowed, code, reason) => ({ allowed, code, reason, remaining });
  if (app.essential) return result(true, 'essential', '关键功能始终可用');
  if (!context.protection) return result(true, 'paused', '保护已暂停，当前规则不执行');
  if (app.mode === 'block') return result(false, 'blocked', '这个应用已被家长设为禁止使用');
  if (app.mode === 'allow') return result(true, 'always', '这是家长设定的始终允许应用');
  if (inWindow(context.time, rules.sleepStart, rules.sleepEnd)) {
    return result(false, 'bedtime', '现在是休息时间，明天再继续吧');
  }
  if (!inWindow(context.time, rules.playStart, rules.playEnd)) {
    return result(false, 'outside-window', `可玩时间为 ${rules.playStart}–${rules.playEnd}`);
  }
  if (remaining === 0) return result(false, 'quota', '今天的游戏额度用完了');
  return result(true, 'within-budget', `还可以玩 ${remaining} 分钟`);
}

export const DEFAULT_REMINDER = Object.freeze({
  enabled: true,
  headline: '你不是想在别墅里\n玩游戏吗？',
  message: '现在还不是时候。\n先完成今天的小目标，再好好享受游戏。'
});

/** Reminder presentation never changes an application policy decision. */
export function shouldShowReminder(decision, context) {
  return Boolean(context.reminder?.enabled && context.mode === 'managed' &&
    context.protection && !context.released && !decision.allowed &&
    ['blocked', 'bedtime', 'outside-window', 'quota'].includes(decision.code));
}

export function validateReminder(input) {
  const headline = String(input.headline ?? '').trim();
  const message = String(input.message ?? '').trim();
  if (!headline || headline.length > 80) throw new Error('提醒标题需要 1–80 个字符');
  if (!message || message.length > 160) throw new Error('提醒正文需要 1–160 个字符');
  return { enabled: Boolean(input.enabled), headline, message };
}

export function createDemoState() {
  return {
    mode: 'managed', protection: true, released: false,
    time: '19:08', usedMinutes: 38, extraMinutes: 0,
    reminder: { ...DEFAULT_REMINDER },
    rules: { dailyMinutes: 60, playStart: '18:00', playEnd: '20:00', sleepStart: '21:00', sleepEnd: '07:00' },
    apps: [
      { id: 'space', name: '星球冒险', caption: '探索类游戏', symbol: '✦', color: 'violet', minutes: 26, mode: 'limited', game: true },
      { id: 'world', name: '方块世界', caption: '益智类游戏', symbol: '▦', color: 'amber', minutes: 12, mode: 'limited', game: true },
      { id: 'race', name: '极速赛道', caption: '竞速类游戏', symbol: 'ϟ', color: 'blue', minutes: 0, mode: 'block', game: true },
      { id: 'learn', name: '学习课堂', caption: '学习工具', symbol: 'A', color: 'green', minutes: 18, mode: 'allow', game: false },
      { id: 'phone', name: '电话', caption: '关键功能 · 不可限制', symbol: '↗', color: 'mint', minutes: 9, mode: 'allow', game: false, essential: true }
    ],
    installRequest: 'pending', timeRequest: false,
    events: [
      { time: '19:02', title: '结束使用方块世界', detail: '本次 12 分钟 · 演示记录' },
      { time: '18:48', title: '一段专注学习时间', detail: '学习课堂 · 不计入游戏额度' },
      { time: '18:26', title: '结束使用星球冒险', detail: '本次 26 分钟 · 演示记录' }
    ]
  };
}
