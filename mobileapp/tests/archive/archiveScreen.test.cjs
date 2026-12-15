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

function loadArchiveScreen() {
  return loadModule(path.join(root, 'src/features/archive/ArchiveScreen.tsx'), {
    'react-i18next': { useTranslation: () => ({ t: (key, values) => (values?.count !== undefined ? `${key}:${values.count}` : key) }) },
    react: { ...React, useState: (initial) => [initial, () => {}] },
  }).default;
}

test('ArchiveScreen distinguishes loading, empty, error, and finished lobbies', () => {
  const ArchiveScreen = loadArchiveScreen();
  const lobby = {
    id: 12,
    title: 'Acropolis Walk',
    status: 'finished',
    playerCount: 2,
    capacity: 2,
    isGameMaster: true,
  };

  const loading = elements(ArchiveScreen({ mode: 'city', lobbies: [], loading: true, onSelectMode() {} }));
  assert.ok(loading.some((node) => node.type === 'Text' && node.props.children === 'api.loading'));

  const empty = elements(ArchiveScreen({ mode: 'museum', lobbies: [], loading: false, onSelectMode() {} }));
  assert.ok(empty.some((node) => node.type.name === 'EmptyState'));

  let retried = 0;
  const failed = elements(ArchiveScreen({
    mode: 'city',
    lobbies: [],
    loading: false,
    error: 'api.networkFailed',
    onSelectMode() {},
    onRetry: () => retried++,
  }));
  assert.ok(failed.some((node) => node.props.description === 'api.networkFailed'));
  const retryButton = failed.find((node) => node.type.name === 'Button' && node.props.label === 'api.retry');
  assert.ok(retryButton);
  retryButton.props.onPress();
  assert.equal(retried, 1);

  const opened = [];
  const modes = [];
  const populated = elements(ArchiveScreen({
    mode: 'city',
    lobbies: [lobby],
    loading: false,
    onSelectMode: (nextMode) => modes.push(nextMode),
    onOpenLobby: (item) => opened.push(item.id),
  }));
  assert.ok(populated.some((node) => node.type.name === 'Badge' && node.props.label === 'archive.count:1'));
  const card = populated.find((node) => node.type.name === 'LobbyCard');
  assert.deepEqual(card.props.lobby, lobby);
  card.props.onOpenLobby(lobby);
  assert.deepEqual(opened, [12]);

  const tabs = populated.find((node) => node.type.name === 'Tabs');
  tabs.props.onSelect('museum');
  assert.deepEqual(modes, ['museum']);
});
