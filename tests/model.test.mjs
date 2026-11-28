import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoState, evaluateApp, inWindow, remainingMinutes, timeToMinutes, shouldShowReminder, validateReminder, DEFAULT_REMINDER } from '../prototype/model.mjs';

function decision(overrides = {}, appChanges = {}, ruleChanges = {}) {
  const state = createDemoState();
  return evaluateApp({ ...state.apps[0], ...appChanges }, { ...state.rules, ...ruleChanges }, { ...state, ...overrides });
}

test('demo starts with 22 minutes remaining and independent state', () => {
  assert.equal(decision().remaining, 22);
  assert.equal(decision().allowed, true);
  const first = createDemoState();
  first.apps[0].mode = 'block';
  assert.equal(createDemoState().apps[0].mode, 'limited');
});
test('play window includes start, excludes end', () => {
  assert.equal(decision({ time: '18:00' }).allowed, true);
  assert.equal(decision({ time: '17:59' }).code, 'outside-window');
  assert.equal(decision({ time: '20:00' }).code, 'outside-window');
});
test('overnight sleep window works on both sides of midnight', () => {
  for (const time of ['21:00', '23:59', '00:00', '06:59']) assert.equal(decision({ time }).code, 'bedtime');
  assert.equal(decision({ time: '07:00' }).code, 'outside-window');
});
test('overnight play windows and empty windows', () => {
  assert.equal(inWindow('00:30', '23:00', '01:00'), true);
  assert.equal(inWindow('01:00', '23:00', '01:00'), false);
  assert.equal(inWindow('12:00', '12:00', '12:00'), false);
});
test('quota exhausted exactly at limit and never negative', () => {
  assert.equal(decision({ usedMinutes: 60 }).code, 'quota');
  assert.equal(remainingMinutes({ dailyMinutes: 60 }, 70), 0);
});
test('extra time is shared quota, not a bypass of restrictions', () => {
  assert.equal(decision({ usedMinutes: 60, extraMinutes: 15 }).remaining, 15);
  assert.equal(decision({ extraMinutes: 15, time: '21:30' }).code, 'bedtime');
  assert.equal(decision({ extraMinutes: 15, time: '20:30' }).code, 'outside-window');
  assert.equal(decision({ extraMinutes: 15 }, { mode: 'block' }).code, 'blocked');
});
test('essential functions survive quota, sleep and blocked configuration', () => {
  assert.equal(decision({ time: '23:00', usedMinutes: 100 }, { essential: true, mode: 'block' }).code, 'essential');
});
test('always allowed applications bypass game restrictions', () => {
  assert.equal(decision({ time: '23:00', usedMinutes: 100 }, { mode: 'allow' }).allowed, true);
});
test('pause removes policy enforcement; explicit block otherwise has priority', () => {
  assert.equal(decision({ protection: false }, { mode: 'block' }).code, 'paused');
  assert.equal(decision({ time: '23:00' }, { mode: 'block' }).code, 'blocked');
});
test('mode is not an OS enforcement claim', () => {
  assert.deepEqual(decision({ mode: 'regular', time: '23:00' }), decision({ mode: 'managed', time: '23:00' }));
});
test('invalid times are rejected', () => {
  for (const time of ['24:00', '7:00', '12:60', '', 'nope']) assert.throws(() => timeToMinutes(time));
});

test('full-screen reminder triggers on each restriction reason in managed mode', () => {
  const state = createDemoState();
  for (const code of ['blocked', 'bedtime', 'outside-window', 'quota']) {
    assert.equal(shouldShowReminder({ allowed: false, code }, state), true);
  }
});
test('ordinary, paused, released or disabled reminder never auto-opens', () => {
  const state = createDemoState();
  const denied = { allowed: false, code: 'blocked' };
  for (const changes of [
    { mode: 'regular' }, { protection: false }, { released: true },
    { reminder: { ...state.reminder, enabled: false } }
  ]) assert.equal(shouldShowReminder(denied, { ...state, ...changes }), false);
});
test('normal play, always allowed and essential applications do not trigger', () => {
  const state = createDemoState();
  for (const app of state.apps.filter(app => app.mode !== 'block')) {
    assert.equal(shouldShowReminder(evaluateApp(app, state.rules, state), state), false);
  }
  assert.equal(shouldShowReminder(decision({ time: '23:00' }, { essential: true }), state), false);
  assert.equal(shouldShowReminder({ allowed: false, code: 'unknown' }, state), false);
});
test('turning off reminder does not allow a blocked application', () => {
  const state = createDemoState();
  state.reminder.enabled = false;
  const denied = evaluateApp(state.apps[2], state.rules, state);
  assert.equal(denied.allowed, false);
  assert.equal(shouldShowReminder(denied, state), false);
});
test('reminder text is trimmed and validated, without modifying the defaults', () => {
  assert.deepEqual(validateReminder({ enabled: true, headline: ' 标题 ', message: '\n正文\n' }), {
    enabled: true, headline: '标题', message: '正文'
  });
  for (const input of [
    { headline: '', message: '正文' }, { headline: '标题', message: ' ' },
    { headline: '字'.repeat(81), message: '正文' }, { headline: '标题', message: '字'.repeat(161) }
  ]) assert.throws(() => validateReminder(input));
  const state = createDemoState();
  state.reminder.headline = '改动';
  assert.equal(createDemoState().reminder.headline, DEFAULT_REMINDER.headline);
});
