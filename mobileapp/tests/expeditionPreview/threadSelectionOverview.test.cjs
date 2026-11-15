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
    path.join(root, 'src/features/expeditionPreview/ThreadSelectionOverviewScreen.tsx'),
    {
      'react-i18next': {
        useTranslation: () => ({
          t: (key, values) => {
            if (key === 'expeditionPreview.threads.progress') {
              return `${values.completed} of ${values.total} locations`;
            }
            return key;
          },
        }),
      },
    },
  );
  return module.ThreadSelectionOverviewScreen || module.default;
}

test('renders one active thread with retained per-thread progress and separate continue action', () => {
  const { previewThreads } = loadModule(path.join(root, 'src/features/expeditionPreview/previewData.ts'));
  const ThreadSelectionOverviewScreen = loadScreen();
  const selected = [];
  const continued = [];

  const tree = elements(ThreadSelectionOverviewScreen({
    activeThreadId: 'thread-a',
    threads: previewThreads,
    completedLocationIds: ['a-location-1'],
    onSelectThread: (id) => selected.push(id),
    onContinue: () => continued.push(true),
  }));

  const badges = tree.filter((element) => element.type.name === 'Badge');
  assert.equal(badges.filter((badge) => badge.props.label === 'expeditionPreview.threads.active').length, 1);
  assert.ok(badges.some((badge) => badge.props.label === 'expeditionPreview.threads.available'));

  const progressLabels = tree
    .filter((element) => element.type === 'Text')
    .map((element) => element.props.children);
  assert.ok(progressLabels.includes('1 of 2 locations'));
  assert.ok(progressLabels.includes('0 of 1 locations'));

  const activate = tree.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.threads.activate');
  activate.props.onPress();
  assert.deepEqual(selected, ['thread-b']);

  const continueButton = tree.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.threads.continue');
  continueButton.props.onPress();
  assert.deepEqual(continued, [true]);
  assert.deepEqual(selected, ['thread-b']);
});

test('completed active thread cannot continue until an incomplete thread is activated', () => {
  const { previewThreads } = loadModule(path.join(root, 'src/features/expeditionPreview/previewData.ts'));
  const ThreadSelectionOverviewScreen = loadScreen();
  const tree = elements(ThreadSelectionOverviewScreen({
    activeThreadId: 'thread-a',
    threads: previewThreads,
    completedLocationIds: ['a-location-1', 'a-location-2'],
    onSelectThread() {},
    onContinue() {},
  }));

  const badges = tree.filter((element) => element.type.name === 'Badge');
  assert.equal(badges.filter((badge) => badge.props.label === 'expeditionPreview.threads.active').length, 0);
  assert.ok(badges.some((badge) => badge.props.label === 'expeditionPreview.threads.complete'));
  const activateButtons = tree.filter((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.threads.activate');
  assert.equal(activateButtons.length, 1);
  const continueButton = tree.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.threads.continue');
  assert.equal(continueButton.props.disabled, true);
});
