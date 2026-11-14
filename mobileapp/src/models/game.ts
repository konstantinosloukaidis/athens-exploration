import type { ImageSourcePropType } from 'react-native';

export type GameId = string;

export type GamePreview = {
  id: GameId;
  image: ImageSourcePropType;
};
