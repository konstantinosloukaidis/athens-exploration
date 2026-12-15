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

function loadFinishScreen() {
  return loadModule(path.join(root, 'src/features/expedition/FinishScreen.tsx'), {
    'react-i18next': {
      useTranslation: () => ({
        t: (key, values) => (values ? `${key}:${JSON.stringify(values)}` : key),
      }),
    },
    react: { ...React, useState: (initial) => [initial, () => {}] },
  }).default;
}

const baseSession = {
  id: 5,
  lobbyId: 9,
  title: 'Ancient Athens',
  status: 'completed',
  deadline: '2026-11-15T12:30:00Z',
  durationMinutes: 30,
  activeThreadPosition: 1,
  currentLocationId: null,
  threads: [
    { position: 1, totalLocations: 2, completedLocations: 2 },
    { position: 2, totalLocations: 1, completedLocations: 1 },
  ],
  locations: [
    { id: 1, threadPosition: 1, position: 1, clue: 'Clue 1', completed: true },
    { id: 2, threadPosition: 1, position: 2, clue: 'Clue 2', completed: true },
    { id: 3, threadPosition: 2, position: 1, clue: 'Clue 3', completed: false },
  ],
  followUps: [
    {
      id: 10,
      locationId: 1,
      prompt: 'Prompt',
      options: [{ position: 1, text: 'A' }],
      selectedOptionPosition: null,
      correctOptionPosition: null,
      explanation: null,
    },
  ],
};

test('FinishScreen offers follow-ups and finish before closing', () => {
  const FinishScreen = loadFinishScreen();
  const tree = elements(FinishScreen({
    session: baseSession,
    loading: false,
    onFollowUps() {},
    onFinish() {},
  }));
  assert.ok(tree.some((node) => node.type.name === 'Button' && node.props.label === 'expedition.finish.followUps'));
  assert.ok(tree.some((node) => node.type.name === 'Button' && node.props.label === 'expedition.finish.finish'));
  assert.ok(!tree.some((node) => node.type === 'Text' && node.props.children === 'expedition.finish.resultsTitle'));
});

test('FinishScreen shows completed and unfinished location results when finished or expired', () => {
  const FinishScreen = loadFinishScreen();
  const closedSession = {
    ...baseSession,
    status: 'expired',
    followUps: [{ ...baseSession.followUps[0], selectedOptionPosition: 1 }],
  };
  const tree = elements(FinishScreen({
    session: closedSession,
    loading: false,
    onFollowUps() {},
    onFinish() {},
  }));
  assert.ok(tree.some((node) => node.type === 'Text' && node.props.children === 'expedition.finish.resultsTitle'));
  const badges = tree.filter((node) => node.type.name === 'Badge');
  assert.deepEqual(
    badges.map((badge) => badge.props.label),
    [
      'expedition.finish.locationCompleted',
      'expedition.finish.locationCompleted',
      'expedition.finish.locationUnfinished',
    ],
  );
  assert.ok(tree.some(
    (node) => node.type === 'Text'
      && node.props.children === 'expedition.finish.followUpsSummary:{"answered":1,"total":1}',
  ));
  assert.ok(tree.some((node) => node.type.name === 'Button' && node.props.label === 'expedition.finish.back'));
});
