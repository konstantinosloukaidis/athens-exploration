import { Pressable, Text, View } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { componentStyles } from './components.styles';

type TabsProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onSelect(value: T): void;
};

export default function Tabs<T extends string>({ options, value, onSelect }: TabsProps<T>) {
  return (
    <View style={componentStyles.tabs}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onSelect(option.value)}
            style={[componentStyles.tab, selected && componentStyles.selectedTab]}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <Text style={[sharedStyles.label, componentStyles.tabLabel, selected && componentStyles.selectedTabLabel]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
