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
});
