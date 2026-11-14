import { Text, View } from 'react-native';
import { sharedStyles } from '../theme/styles';
import Badge from './Badge';
import Button from './Button';
import { componentStyles as styles } from './components.styles';

type PageHeadingProps = {
  title: string;
  description: string;
  backLabel: string;
  onBack(): void;
  badge?: string;
};

export default function PageHeading({ title, description, backLabel, onBack, badge }: PageHeadingProps) {
  return (
    <View style={styles.pageHeading}>
      <View style={styles.pageNavigation}>
        <Button label={backLabel} icon="arrow-back" variant="text" onPress={onBack} style={styles.pageBack} />
        {badge && <Badge label={badge} tone="highlight" style={styles.pageBadge} />}
      </View>
      <Text style={[sharedStyles.heading, styles.pageTitle]}>{title}</Text>
      <Text style={[sharedStyles.body, styles.pageDescription]}>{description}</Text>
    </View>
  );
}
