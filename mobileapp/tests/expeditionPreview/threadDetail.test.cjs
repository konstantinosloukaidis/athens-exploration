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
    path.join(root, 'src/features/expeditionPreview/ThreadDetailScreen.tsx'),
    {
      'react-i18next': {
        useTranslation: () => ({
          t: (key, values) => {
            if (key === 'expeditionPreview.clue.question') {
              return `Question ${values.current} of ${values.total}`;
            }
            return key;
          },
        }),
      },
    },
  );
  return module.ThreadDetailScreen || module.default;
}

const { previewLocations } = loadModule(path.join(root, 'src/features/expeditionPreview/previewData.ts'));

test('renders current question clue, hides target name, and routes arrival action only to simulation callback', () => {
  const ThreadDetailScreen = loadScreen();
  const events = [];
  const tree = elements(ThreadDetailScreen({
    location: previewLocations['a-location-1'],
    questionNumber: 1,
    questionCount: 3,
    completed: false,
    onSimulateArrival: () => events.push('arrival'),
    onBack: () => events.push('back'),
  }));

  const texts = tree.filter((element) => element.type === 'Text').map((element) => element.props.children);
  assert.ok(texts.includes('Question 1 of 3'));
  assert.ok(texts.includes('expeditionPreview.content.clueA1'));
  assert.ok(texts.includes('expeditionPreview.clue.arrivalPending'));
  assert.ok(!texts.includes('expeditionPreview.content.locationA1'));
  assert.ok(!texts.includes('expeditionPreview.content.locationA2'));
  assert.ok(!texts.includes('expeditionPreview.content.clueA2'));

  const simulateButton = tree.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.clue.simulateArrival');
  assert.ok(simulateButton);
  simulateButton.props.onPress();
  assert.deepEqual(events, ['arrival']);

  const continueButton = tree.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.clue.continue');
  assert.equal(continueButton, undefined);
});

test('shows verified arrival state with revealed location and continue action', () => {
  const ThreadDetailScreen = loadScreen();
  const events = [];
  const tree = elements(ThreadDetailScreen({
    location: previewLocations['a-location-2'],
    questionNumber: 2,
    questionCount: 3,
    completed: true,
    onSimulateArrival: () => events.push('arrival'),
    onBack: () => events.push('back'),
  }));

  const texts = tree.filter((element) => element.type === 'Text').map((element) => element.props.children);
  assert.ok(texts.includes('Question 2 of 3'));
  assert.ok(texts.includes('expeditionPreview.content.clueA2'));
  assert.ok(texts.includes('expeditionPreview.content.locationA2'));
  assert.ok(texts.includes('expeditionPreview.clue.arrivalSimulated'));

  const simulateButton = tree.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.clue.simulateArrival');
  assert.equal(simulateButton, undefined);

  const continueButton = tree.find((element) => element.type.name === 'Button' && element.props.label === 'expeditionPreview.clue.continue');
  assert.ok(continueButton);
  continueButton.props.onPress();
  assert.deepEqual(events, ['back']);
});
