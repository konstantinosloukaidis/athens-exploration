import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { sharedStyles } from '../theme/styles';
import IconLabel from './IconLabel';
import { componentStyles } from './components.styles';

type DetailTileProps = {
  icon: ComponentProps<typeof IconLabel>['icon'];
  label: string;
  value: string;
};

export default function DetailTile({ icon, label, value }: DetailTileProps) {
  return (
    <View style={componentStyles.detailTile}>
      <IconLabel icon={icon} label={label} />
      <Text style={[sharedStyles.label, componentStyles.detailValue]}>{value}</Text>
    </View>
  );
}
