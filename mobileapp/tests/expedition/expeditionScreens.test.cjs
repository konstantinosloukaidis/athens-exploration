const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');
const { ApiError } = loadModule(path.join(root, 'src/api/client.ts'));
const {
  formatRemainingTime,
  getRemainingSeconds,
  isSupersededDeviceError,
} = loadModule(path.join(root, 'src/features/expedition/sessionState.ts'), {
  '../../api/client': { ApiError },
});

const i18nOverride = {
  'react-i18next': { useTranslation: () => ({ t: (key) => key, i18n: { language: 'en' } }) },
};

const ExpeditionPage = loadModule(path.join(root, 'src/features/expedition/ExpeditionPage.tsx'), i18nOverride).default;
const ThreadsScreen = loadModule(path.join(root, 'src/features/expedition/ThreadsScreen.tsx'), i18nOverride).default;
const ClueScreen = loadModule(path.join(root, 'src/features/expedition/ClueScreen.tsx'), i18nOverride).default;
const FinishScreen = loadModule(path.join(root, 'src/features/expedition/FinishScreen.tsx'), i18nOverride).default;

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}

function buttonByLabel(tree, label) {
  return nodes(tree).find((node) => node.props?.label === label);
}

test('countdown helpers compute and format remaining time', () => {
  const now = Date.parse('2026-12-15T20:00:00.000Z');
  assert.equal(getRemainingSeconds('2026-12-15T20:05:09.000Z', now), 309);
  assert.equal(getRemainingSeconds('2026-12-15T19:59:00.000Z', now), 0);
  assert.equal(getRemainingSeconds('not-a-date', now), null);
  assert.equal(formatRemainingTime(309), '05:09');
  assert.equal(formatRemainingTime(0), '00:00');
  assert.equal(formatRemainingTime(3661), '1:01:01');
});

test('isSupersededDeviceError identifies authority-fence ApiErrors only', () => {
  assert.equal(isSupersededDeviceError(new ApiError(409, 'Superseded', 'DEVICE_SUPERSEDED')), true);
  assert.equal(isSupersededDeviceError(new ApiError(409, 'Revoked', 'SESSION_AUTHORITY_REVOKED')), true);
  assert.equal(isSupersededDeviceError(new ApiError(409, 'Closed', 'PLAY_SESSION_CLOSED')), false);
  assert.equal(isSupersededDeviceError(new Error('Network down')), false);
});

test('ExpeditionPage renders countdown, offline banner, expired banner, and takeover action', () => {
  let retried = 0;
  let tookOver = 0;
  const active = ExpeditionPage({
    title: 'expedition.threads.title',
    loading: false,
    countdown: '12:34',
    onRetry: () => retried++,
    onBack() {},
  });
  assert.ok(nodes(active).some((node) => node.props?.label === 'expedition.timeRemaining' && node.props?.value === '12:34'));

  const offline = ExpeditionPage({
    title: 'expedition.threads.title',
    loading: false,
    offline: true,
    onRetry: () => retried++,
    onBack() {},
  });
  assert.ok(nodes(offline).some((node) => node.props?.title === 'expedition.offline.title'));
  buttonByLabel(offline, 'expedition.offline.reconnect').props.onPress();
  assert.equal(retried, 1);

  const superseded = ExpeditionPage({
    title: 'expedition.threads.title',
    loading: false,
    superseded: true,
    onRetry() {},
    onTakeover: () => tookOver++,
    onBack() {},
  });
  assert.ok(nodes(superseded).some((node) => node.props?.title === 'expedition.takeover.supersededTitle'));
  buttonByLabel(superseded, 'expedition.takeover.action').props.onPress();
  assert.equal(tookOver, 1);

  const expired = ExpeditionPage({
    title: 'expedition.threads.title',
    loading: false,
    expired: true,
    superseded: true,
    onRetry() {},
    onTakeover() {},
    onBack() {},
  });
  assert.ok(nodes(expired).some((node) => node.props?.title === 'expedition.expiredBannerTitle'));
  assert.equal(buttonByLabel(expired, 'expedition.takeover.action').props.disabled, true);
});

test('ThreadsScreen, ClueScreen, and FinishScreen lock actions when locked or expired and show arrival explanations', () => {
  const session = {
    id: 19,
    lobbyId: 8,
    title: 'Athens Walk',
    status: 'playing',
    deadline: '2026-12-15T20:30:00.000Z',
    durationMinutes: 30,
    activeThreadPosition: 1,
    currentLocationId: 101,
    threads: [
      { position: 1, totalLocations: 2, completedLocations: 0 },
      { position: 2, totalLocations: 1, completedLocations: 0 },
    ],
    locations: [],
    followUps: [{ id: 1, locationId: 101, prompt: 'Q?', options: [], selectedOptionPosition: null, correctOptionPosition: null, explanation: null }],
  };

  const threadsLocked = ThreadsScreen({ session, loading: false, locked: true, onSelectThread() {}, onContinue() {} });
  assert.equal(buttonByLabel(threadsLocked, 'expedition.threads.activate').props.disabled, true);
  assert.equal(buttonByLabel(threadsLocked, 'expedition.threads.continue').props.disabled, true);

  const clueWithExplanation = ClueScreen({
    location: { id: 101, threadPosition: 1, position: 1, clue: 'Clue', completed: true, explanation: 'Built in 447 BC.' },
    totalLocations: 2,
    loading: false,
    onVerifyArrival() {},
    onContinue() {},
  });
  assert.ok(nodes(clueWithExplanation).some(
    (node) => node.props?.title === 'expedition.clue.explanationTitle' && node.props?.description === 'Built in 447 BC.',
  ));

  const clueWithoutExplanation = ClueScreen({
    location: { id: 101, threadPosition: 1, position: 1, clue: 'Clue', completed: true, explanation: null },
    totalLocations: 2,
    loading: false,
    locked: true,
    onVerifyArrival() {},
    onContinue() {},
  });
  assert.equal(nodes(clueWithoutExplanation).some((node) => node.props?.title === 'expedition.clue.explanationTitle'), false);
  assert.equal(buttonByLabel(clueWithoutExplanation, 'expedition.clue.continue').props.disabled, true);

  const finishExpired = FinishScreen({
    session: { ...session, status: 'completed' },
    loading: false,
    expired: true,
    locked: true,
    onFollowUps() {},
    onFinish() {},
  });
  assert.equal(buttonByLabel(finishExpired, 'expedition.finish.followUps'), undefined);
  assert.equal(buttonByLabel(finishExpired, 'expedition.finish.back').props.disabled, false);
});
