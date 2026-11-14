const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const loadComponent = require('../helpers/loadModule.cjs');

const componentsDirectory = path.resolve(__dirname, '../../src/components');
const { default: Button, ButtonContent } = loadComponent(path.join(componentsDirectory, 'Button.tsx'));
const { theme } = loadComponent(path.resolve(__dirname, '../../src/theme/tokens.ts'));

test('buttons without a callback cannot be enabled', () => {
  const button = Button({ label: 'Create', disabled: false });
  assert.equal(button.props.disabled, true);
  assert.equal(button.props.accessibilityState.disabled, true);
  assert.equal(button.props.onPress, undefined);
  assert.equal(button.props.children.props.disabled, true);
});

test('enabled buttons preserve the supplied action and pressed feedback', () => {
  let calls = 0;
  const button = Button({ label: 'Enter', onPress: () => calls++ });
  assert.equal(button.props.disabled, false);
  button.props.onPress();
  assert.equal(calls, 1);
  assert.equal(button.props.style({ pressed: true }).at(-1).opacity, 0.85);
});

test('explicitly disabled buttons remain disabled even with a callback', () => {
  const button = Button({ label: 'Join', onPress() {}, disabled: true });
  assert.equal(button.props.disabled, true);
  assert.equal(button.props.accessibilityState.disabled, true);
  assert.equal(button.props.children.props.disabled, true);
});

test('outlined and disabled content retain their label and icon colors', () => {
  for (const disabled of [false, true]) {
    const content = ButtonContent({ label: 'Join', icon: 'vpn-key', variant: 'outline', disabled });
    const [icon, label] = content.props.children;
    const expected = disabled ? theme.colors.outline : theme.colors.primaryContainer;
    assert.equal(icon.props.color, expected);
    assert.equal(label.props.style[1].color, expected);
    assert.equal(label.props.children, 'Join');
  }
});

test('tabs accept arbitrary options and return the selected value', () => {
  const Tabs = loadComponent(path.join(componentsDirectory, 'Tabs.tsx')).default;
  const selections = [];
  const tabs = Tabs({
    options: [{ value: 'overview', label: 'Overview' }, { value: 'details', label: 'Details' }],
    value: 'details',
    onSelect: (value) => selections.push(value),
  }).props.children;
  assert.equal(tabs[0].props.accessibilityState.selected, false);
  assert.equal(tabs[1].props.accessibilityState.selected, true);
  tabs[0].props.onPress();
  assert.deepEqual(selections, ['overview']);
});

test('cards support both static content and an accessible whole-card action', () => {
  const Card = loadComponent(path.join(componentsDirectory, 'Card.tsx')).default;
  assert.equal(Card({ children: 'Content' }).type, 'View');
  let calls = 0;
  const card = Card({ children: 'Content', onPress: () => calls++ });
  assert.equal(card.type, 'Pressable');
  assert.equal(card.props.accessibilityRole, 'button');
  card.props.onPress();
  assert.equal(calls, 1);
});

test('secondary and text button variants preserve disabled-state precedence', () => {
  for (const variant of ['secondary', 'text']) {
    const enabled = Button({ label: 'Action', onPress() {}, variant });
    const disabled = Button({ label: 'Action', variant });
    const flattenStyle = (styles) => Object.assign({}, ...styles.filter(Boolean));
    const enabledStyle = flattenStyle(enabled.props.style({ pressed: false }));
    const disabledStyle = flattenStyle(disabled.props.style({ pressed: false }));
    assert.equal(enabledStyle.backgroundColor, variant === 'secondary' ? theme.colors.secondary : 'transparent');
    assert.equal(disabledStyle.backgroundColor, theme.colors.surfaceContainerLow);
    assert.equal(disabled.props.accessibilityState.disabled, true);
  }
});

test('input fields support controlled text, accessible labels and trailing actions', () => {
  const InputField = loadComponent(path.join(componentsDirectory, 'InputField.tsx')).default;
  const changes = [];
  const trailingAction = 'Paste control';
  const field = InputField({
    label: 'Invitation',
    value: 'AKR-940',
    onChangeText: (value) => changes.push(value),
    trailingAction,
  });
  const [input, action] = field.props.children[1].props.children;
  assert.equal(input.props.accessibilityLabel, 'Invitation');
  assert.equal(input.props.value, 'AKR-940');
  assert.equal(action, trailingAction);
  input.props.onChangeText('https://example.test/invite/long-code');
  assert.deepEqual(changes, ['https://example.test/invite/long-code']);
});

test('expandable cards hide collapsed details and expose accessible toggle state', () => {
  const ExpandableCard = loadComponent(path.join(componentsDirectory, 'ExpandableCard.tsx')).default;
  let toggles = 0;
  const props = {
    title: 'Any item', children: 'Details', footer: 'Action', selected: false,
    selectedLabel: 'Selected', toggleLabel: 'Show details', onToggle: () => toggles++,
  };
  const collapsed = ExpandableCard({ ...props, expanded: false });
  const toggle = collapsed.props.children[2].props.children[1];
  assert.equal(collapsed.props.children[4], false);
  assert.equal(toggle.props.accessibilityState.expanded, false);
  toggle.props.onPress();
  assert.equal(toggles, 1);
  const expanded = ExpandableCard({ ...props, expanded: true });
  assert.equal(expanded.props.children[2].props.children[1].props.accessibilityState.expanded, true);
  assert.deepEqual(Array.from(expanded.props.children[4].props.children), ['Details', 'Action']);
});
