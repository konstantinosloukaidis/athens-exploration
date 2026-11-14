import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { sharedStyles } from '../theme/styles';
import Badge from './Badge';
import Card from './Card';
import IconButton from './IconButton';
import { componentStyles } from './components.styles';

type ExpandableCardProps = {
  title: string;
  media?: ReactNode;
  summary?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  expanded: boolean;
  selected: boolean;
  selectedLabel: string;
  toggleLabel: string;
  onToggle(): void;
};

export default function ExpandableCard({
  title, media, summary, children, footer, expanded, selected, selectedLabel, toggleLabel, onToggle,
}: ExpandableCardProps) {
  return (
    <Card style={[componentStyles.expandableCard, selected && componentStyles.selectedCard]}>
      {media}
      {selected && <Badge label={selectedLabel} style={componentStyles.selectedBadge} />}
      <View style={componentStyles.expandableHeading}>
        <Text style={[sharedStyles.heading, componentStyles.expandableTitle]}>{title}</Text>
        <IconButton
          icon={expanded ? 'expand-less' : 'expand-more'}
          label={toggleLabel}
          onPress={onToggle}
          accessibilityState={{ expanded }}
        />
      </View>
      {summary}
      {expanded && <View style={componentStyles.expandedContent}>{children}{footer}</View>}
    </Card>
  );
}
