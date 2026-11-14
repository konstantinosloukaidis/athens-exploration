import type { ReactNode } from 'react';
import { Image, Text, View, type ImageSourcePropType } from 'react-native';
import { sharedStyles } from '../theme/styles';
import Card from './Card';
import { componentStyles as styles } from './components.styles';

type SummaryCardProps = {
  image: ImageSourcePropType;
  title: string;
  subtitle: string;
  labels?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
};

export default function SummaryCard({ image, title, subtitle, labels, action, children }: SummaryCardProps) {
  return (
    <Card style={styles.summaryCard}>
      <View style={styles.summaryHeading}>
        <Image source={image} accessibilityLabel={title} style={styles.summaryImage} />
        <View style={styles.summaryContent}>
          {labels}
          <Text style={[sharedStyles.heading, styles.summaryTitle]}>{title}</Text>
          <Text style={[sharedStyles.detail, styles.summarySubtitle]}>{subtitle}</Text>
        </View>
        {action}
      </View>
      {children}
    </Card>
  );
}
