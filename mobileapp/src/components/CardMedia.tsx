import { Image, Text, View, type ImageSourcePropType, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { sharedStyles } from '../theme/styles';
import { componentStyles } from './components.styles';

type CardMediaProps = {
  image: ImageSourcePropType;
  caption: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  captionStyle?: StyleProp<TextStyle>;
};

export default function CardMedia({ image, caption, accessibilityLabel = caption, style, captionStyle }: CardMediaProps) {
  return (
    <View style={[componentStyles.cardImage, style]}>
      <Image source={image} style={componentStyles.absoluteFill} resizeMode="cover" accessibilityLabel={accessibilityLabel} />
      <View style={componentStyles.imageCaption}>
        <Text style={[sharedStyles.heading, componentStyles.imageTitle, captionStyle]}>{caption}</Text>
      </View>
    </View>
  );
}
