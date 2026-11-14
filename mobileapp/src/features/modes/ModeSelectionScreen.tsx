import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import AppChrome from '../../components/AppChrome';
import ImageCard from '../../components/ImageCard';
import type { LobbyMode } from '../../models/lobby';
import { sharedStyles } from '../../theme/styles';

const cityImage = require('../../../assets/modes/city.jpg');
const museumImage = require('../../../assets/modes/museum.jpg');

export default function ModeSelectionScreen({ onSelectMode }: { onSelectMode(mode: LobbyMode): void }) {
  const { t } = useTranslation();

  return (
    <AppChrome activeTab="explore">
      <ScrollView
        style={sharedStyles.fill}
        contentContainerStyle={sharedStyles.spaciousContent}
        showsVerticalScrollIndicator={false}
      >
        <ImageCard
          title={t('modeSelection.cityTitle')}
          description={t('modeSelection.cityDescription')}
          actionLabel={t('modeSelection.cityAction')}
          image={cityImage}
          onPress={() => onSelectMode('city')}
        />
        <ImageCard
          title={t('modeSelection.museumTitle')}
          description={t('modeSelection.museumDescription')}
          actionLabel={t('modeSelection.museumAction')}
          image={museumImage}
          onPress={() => onSelectMode('museum')}
        />
      </ScrollView>
    </AppChrome>
  );
}
