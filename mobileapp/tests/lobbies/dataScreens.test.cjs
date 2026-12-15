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

function screen(filename, extra = {}) {
  return loadModule(path.join(root, filename), {
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
    '../../components/AppChrome': { __esModule: true, default: 'AppChrome' },
    react: { ...React, useState: (initial) => [initial, () => {}] },
    ...extra,
  }).default;
}

test('lobby list renders backend summaries and distinguishes loading, empty, and error states', () => {
  const PersonalLobbiesScreen = screen('src/features/lobbies/PersonalLobbiesScreen.tsx');
  const lobby = {
    id: 42,
    title: 'Backend lobby',
    status: 'waiting',
    playerCount: 1,
    capacity: 2,
    isGameMaster: true,
  };
  const data = elements(PersonalLobbiesScreen({ mode: 'city', lobbies: [lobby], loading: false, onSelectMode() {} }));
  assert.ok(!data.some((element) => element.type === 'AppChrome'));
  const card = data.find((element) => element.type.name === 'LobbyCard');
  assert.deepEqual(card.props.lobby, lobby);
  assert.equal('availability' in card.props.lobby, false);
  assert.equal('inviteCode' in card.props.lobby, false);

  const loading = elements(PersonalLobbiesScreen({ mode: 'city', lobbies: [], loading: true, onSelectMode() {} }));
  assert.ok(loading.some((element) => element.type === 'Text' && element.props.children === 'api.loading'));
  const empty = elements(PersonalLobbiesScreen({ mode: 'city', lobbies: [], loading: false, onSelectMode() {} }));
  assert.ok(empty.some((element) => element.type.name === 'EmptyState'));
  const failed = elements(PersonalLobbiesScreen({
    mode: 'city',
    lobbies: [],
    loading: false,
    error: 'api.requestFailed',
    onSelectMode() {},
  }));
  assert.ok(failed.some((element) => element.props.description === 'api.requestFailed'));
  assert.ok(!failed.some((element) => element.type.name === 'EmptyState'));
});

test('local City preview entry stays separate from personal lobby data', () => {
  const PersonalLobbiesScreen = screen('src/features/lobbies/PersonalLobbiesScreen.tsx');
  const onPreviewExpedition = [];
  const city = elements(PersonalLobbiesScreen({
    mode: 'city',
    lobbies: [],
    loading: false,
    onSelectMode() {},
    onPreviewExpedition: () => onPreviewExpedition.push(true),
  }));
  const preview = city.find((element) => element.type.name === 'Button' && element.props.label === 'lobbies.previewCity');
  assert.ok(preview);
  preview.props.onPress();
  assert.deepEqual(onPreviewExpedition, [true]);
  assert.ok(city.some((element) => element.type.name === 'EmptyState'));

  const museum = elements(PersonalLobbiesScreen({
    mode: 'museum',
    lobbies: [],
    loading: false,
    onSelectMode() {},
    onPreviewExpedition() {},
  }));
  assert.ok(!museum.some((element) => element.type.name === 'Button' && element.props.label === 'lobbies.previewCity'));
});

test('join form submits a trimmed invitation token and shows actual request errors', () => {
  let token = '';
  const JoinLobbyScreen = screen('src/features/lobbies/JoinLobbyScreen.tsx', {
    react: { ...React, useState: () => [token, (value) => { token = value; }] },
    'react-native': {
      KeyboardAvoidingView: 'KeyboardAvoidingView',
      Platform: { OS: 'ios' },
      ScrollView: 'ScrollView',
      StyleSheet: { create: (styles) => styles },
      Text: 'Text',
      View: 'View',
    },
  });
  const onJoin = [];
  const initial = elements(JoinLobbyScreen({ joining: false, onJoin: (value) => onJoin.push(value) }));
  assert.ok(!initial.some((element) => element.type === 'AppChrome'));
  const input = initial.find((element) => element.type.name === 'InputField');
  assert.equal(input.props.label, 'joinLobby.invitationTokenLabel');
  assert.equal(input.props.maxLength, 8);
  input.props.onChangeText(' AB12CD ');
  const submitted = elements(JoinLobbyScreen({ joining: false, onJoin: (value) => onJoin.push(value) }));
  const join = submitted.find((element) => element.type.name === 'Button' && element.props.label === 'joinLobby.join');
  assert.equal(join.props.disabled, false);
  join.props.onPress();
  assert.deepEqual(onJoin, ['AB12CD']);

  const failed = elements(JoinLobbyScreen({ joining: false, error: 'api.requestFailed', onJoin() {} }));
  assert.ok(failed.some((element) => element.props.description === 'api.requestFailed'));
  assert.ok(!failed.some((element) => element.type.name === 'JoinLobbyPreview'));

  let cleared = 0;
  const withClear = elements(JoinLobbyScreen({
    joining: false,
    error: 'api.requestFailed',
    onJoin() {},
    onClearError: () => cleared++,
  }));
  withClear.find((element) => element.type.name === 'InputField').props.onChangeText('NEW123');
  assert.equal(cleared, 1);
});

const cityLobby = {
  id: 8,
  game: { id: 7, version: 3, mode: 'city', title: 'Prepared game' },
  status: 'waiting',
  capacity: 2,
  playerCount: 1,
  followUpsEnabled: false,
  everyoneReady: false,
  participants: [{ accountId: 5, gameMaster: true, ready: false, teamNumber: 1 }],
  playSessionId: null,
  startedAt: null,
  deadline: null,
};
function room(props) {
  const LobbyRoomScreen = screen('src/features/lobbies/LobbyRoomScreen.tsx');
  const calls = { readiness: [], start: 0, retry: 0 };
  const tree = elements(LobbyRoomScreen({
    details: cityLobby,
    currentAccountId: 5,
    loading: false,
    onRetry: () => calls.retry++,
    onSetReadiness: (ready) => calls.readiness.push(ready),
    onStart: () => calls.start++,
    ...props,
  }));
  const button = (label) => tree.find((node) => node.type.name === 'Button' && node.props.label === label);
  const texts = tree.filter((node) => node.type === 'Text').map((node) => node.props.children);
  return { tree, calls, button, texts };
}

test('lobby room lets a City participant toggle readiness and only a ready Game Master start', () => {
  const waiting = room();
  assert.ok(waiting.texts.includes('Prepared game'));
  assert.ok(waiting.tree.some((node) => node.props.label === 'lobbyRoom.capacity'));
  assert.ok(!waiting.tree.some((node) => node.props.label === 'lobbyRoom.duration'));
  assert.ok(!waiting.tree.some((node) => node.props.label === 'lobbyRoom.version'));
  assert.ok(waiting.texts.includes('lobbyRoom.waitingForReady'));
  assert.ok(waiting.tree.some((node) => node.props.label === 'lobbyRoom.notReady'));
  assert.equal(waiting.button('lobbyRoom.start'), undefined);
  waiting.button('lobbyRoom.markReady').props.onPress();
  assert.deepEqual(waiting.calls.readiness, [true]);

  const ready = room({
    details: { ...cityLobby, everyoneReady: true, participants: [{ ...cityLobby.participants[0], ready: true }] },
    loading: true,
  });
  assert.equal(ready.button('lobbyRoom.markNotReady').props.disabled, true);
  ready.button('lobbyRoom.markNotReady').props.onPress();
  assert.deepEqual(ready.calls.readiness, [false]);
  assert.equal(ready.button('lobbyRoom.start').props.disabled, true);
  ready.button('lobbyRoom.start').props.onPress();
  assert.equal(ready.calls.start, 1);

  const member = room({
    details: {
      ...cityLobby,
      everyoneReady: true,
      participants: [{ ...cityLobby.participants[0], gameMaster: false, ready: true }],
    },
  });
  assert.equal(member.button('lobbyRoom.start'), undefined);
});

test('lobby room hides manual readiness for Museum and controls for unconfigured or started lobbies', () => {
  const museum = room({
    details: { ...cityLobby, game: { ...cityLobby.game, mode: 'museum' }, everyoneReady: true },
  });
  assert.equal(museum.button('lobbyRoom.markReady'), undefined);
  assert.ok(museum.button('lobbyRoom.start'));

  const unconfigured = room({ details: { ...cityLobby, game: null } });
  assert.ok(unconfigured.tree.some((node) => node.props.description === 'lobbyRoom.unconfigured'));
  assert.equal(unconfigured.button('lobbyRoom.markReady'), undefined);

  const started = room({ details: { ...cityLobby, status: 'inRoute', playSessionId: 99, everyoneReady: true } });
  assert.ok(started.tree.some((node) => node.props.description === 'lobbyRoom.session'));
  assert.equal(started.button('lobbyRoom.markReady'), undefined);
  assert.equal(started.button('lobbyRoom.start'), undefined);
});

test('lobby room shows one retryable error with or without loaded details', () => {
  assert.ok(room({ details: null, loading: true }).texts.includes('lobbyRoom.loading'));
  const failed = room({ details: null, error: 'api.requestFailed' });
  assert.ok(failed.tree.some((node) => node.props.description === 'api.requestFailed'));
  failed.button('api.retry').props.onPress();
  assert.equal(failed.calls.retry, 1);
  const savingFailed = room({ error: 'nope' });
  assert.equal(savingFailed.tree.filter((node) => node.props.description === 'nope').length, 1);
  assert.ok(savingFailed.texts.includes('Prepared game'));
  savingFailed.button('api.retry').props.onPress();
  assert.equal(savingFailed.calls.retry, 1);
});

test('lobby room localizes status without a game, shows loading with stale details, and a started fallback', () => {
  const noGame = room({ details: { ...cityLobby, game: null } });
  assert.ok(noGame.tree.some((node) => node.props.label === 'lobbyRoom.status' && node.props.value === 'lobbyRoom.statusWaiting'));
  const unknown = room({ details: { ...cityLobby, status: 'weird' } });
  assert.ok(unknown.tree.some((node) => node.props.value === 'lobbyRoom.statusUnknown'));
  const inRoute = room({ details: { ...cityLobby, status: 'inRoute' } });
  assert.ok(inRoute.tree.some((node) => node.props.value === 'lobbyRoom.statusInRoute'));

  assert.ok(room({ loading: true }).texts.includes('lobbyRoom.loading'));
  assert.ok(!room().texts.includes('lobbyRoom.loading'));

  const started = room({ details: { ...cityLobby, status: 'inRoute', playSessionId: null } });
  assert.ok(started.tree.some((node) => node.props.description === 'lobbyRoom.startedNoSession'));
});

test('personal lobbies empty state is mode-specific for City and Museum', () => {
  const PersonalLobbiesScreen = screen('src/features/lobbies/PersonalLobbiesScreen.tsx');
  const cityEmpty = elements(PersonalLobbiesScreen({
    mode: 'city',
    lobbies: [],
    loading: false,
    onSelectMode() {},
  }));
  const museumEmpty = elements(PersonalLobbiesScreen({
    mode: 'museum',
    lobbies: [],
    loading: false,
    onSelectMode() {},
  }));
  assert.ok(cityEmpty.some((node) => node.props?.description === 'lobbies.emptyBody'));
  assert.ok(museumEmpty.some((node) => node.props?.description === 'lobbies.emptyBodyMuseum'));
});

test('lobby room shows invitation retrieval, copy, and share controls while waiting', () => {
  let loaded = 0;
  let copied = 0;
  let shared = 0;
  const waiting = room({
    onLoadInvitation: () => loaded++,
  });
  waiting.button('lobbyRoom.showInvitation').props.onPress();
  assert.equal(loaded, 1);

  const revealed = room({
    invitationToken: 'TOKEN-XYZ',
    onCopyInvitation: () => copied++,
    onShareInvitation: () => shared++,
  });
  assert.ok(revealed.texts.includes('TOKEN-XYZ'));
  revealed.button('lobbyRoom.copyInvitation').props.onPress();
  revealed.button('lobbyRoom.shareInvitation').props.onPress();
  assert.equal(copied, 1);
  assert.equal(shared, 1);

  const started = room({
    details: { ...cityLobby, status: 'inRoute', playSessionId: 99 },
    invitationToken: 'TOKEN-XYZ',
    onLoadInvitation: () => loaded++,
  });
  assert.equal(started.button('lobbyRoom.showInvitation'), undefined);
  assert.ok(!started.texts.includes('TOKEN-XYZ'));
});
