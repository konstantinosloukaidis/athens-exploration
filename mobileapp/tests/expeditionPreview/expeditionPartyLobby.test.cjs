const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function elements(tree) {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...elements(tree.props.children)];
}

function loadScreen() {
  const module = loadModule(
    path.join(root, 'src/features/expeditionPreview/ExpeditionPartyLobbyScreen.tsx'),
    { 'react-i18next': { useTranslation: () => ({ t: (key) => key }) } },
  );
  return module.ExpeditionPartyLobbyScreen || module.default;
}

test('renders two stacked explorers with localized names, roles, and readiness states', () => {
  const ExpeditionPartyLobbyScreen = loadScreen();
  const tree = elements(ExpeditionPartyLobbyScreen({
    selfReady: false,
    partnerReady: true,
    onSetSelfReady() {},
    onSimulatePartnerReady() {},
    onStart() {},
  }));

  const rows = tree.filter((element) => element.type.name === 'DetailRow');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].props.label, 'expeditionPreview.lobby.you');
  assert.equal(rows[0].props.value, 'expeditionPreview.lobby.gameMaster');
  assert.equal(rows[0].props.stacked, true);
  assert.equal(rows[1].props.label, 'expeditionPreview.lobby.partner');
  assert.equal(rows[1].props.value, 'expeditionPreview.lobby.explorer');
  assert.equal(rows[1].props.stacked, true);

  const badges = tree.filter((element) => element.type.name === 'Badge');
  assert.deepEqual(
    badges.map((badge) => [badge.props.label, badge.props.tone]),
    [
      ['expeditionPreview.lobby.waiting', 'muted'],
      ['expeditionPreview.lobby.ready', 'success'],
    ],
  );
});

test('calls ready toggle, preview partner action, and gates start action by readiness', () => {
  const ExpeditionPartyLobbyScreen = loadScreen();
  const events = [];
  const pending = elements(ExpeditionPartyLobbyScreen({
    selfReady: false,
    partnerReady: false,
    onSetSelfReady: (ready) => events.push(['self', ready]),
    onSimulatePartnerReady: () => events.push(['partner']),
    onStart: () => events.push(['start']),
  }));

  const readyButton = pending.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.lobby.readyAction');
  readyButton.props.onPress();
  const partnerButton = pending.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.lobby.simulatePartner');
  partnerButton.props.onPress();
  const blockedStart = pending.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.lobby.start');
  assert.equal(blockedStart.props.disabled, true);
  assert.ok(pending.some((element) => element.type === 'Text' && element.props.children === 'expeditionPreview.lobby.waitingForReady'));

  const ready = elements(ExpeditionPartyLobbyScreen({
    selfReady: true,
    partnerReady: true,
    onSetSelfReady: (isReady) => events.push(['self', isReady]),
    onSimulatePartnerReady: () => events.push(['partner']),
    onStart: () => events.push(['start']),
  }));
  const unreadyButton = ready.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.lobby.unreadyAction');
  unreadyButton.props.onPress();
  const startButton = ready.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.lobby.start');
  assert.equal(startButton.props.disabled, false);
  startButton.props.onPress();

  assert.deepEqual(events, [
    ['self', true],
    ['partner'],
    ['self', false],
    ['start'],
  ]);
});
