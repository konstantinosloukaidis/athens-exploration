import { Text, View, type ImageSourcePropType } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { ButtonContent } from './Button';
import Card from './Card';
import CardMedia from './CardMedia';
import { componentStyles } from './components.styles';

type ImageCardProps = {
  title: string;
  description: string;
  actionLabel: string;
  image: ImageSourcePropType;
  onPress(): void;
};

export default function ImageCard({ title, description, actionLabel, image, onPress }: ImageCardProps) {
  return (
    <Card style={componentStyles.imageCard} onPress={onPress}>
      <CardMedia image={image} caption={title} />
      <Text style={[sharedStyles.body, componentStyles.imageDescription]}>{description}</Text>
      <View style={[sharedStyles.button, componentStyles.imageAction]}>
        <ButtonContent
          label={actionLabel}
          icon="arrow-forward"
          iconSize={20}
          iconPosition="end"
          labelStyle={componentStyles.imageActionLabel}
        />
      </View>
    </Card>
  );
}
