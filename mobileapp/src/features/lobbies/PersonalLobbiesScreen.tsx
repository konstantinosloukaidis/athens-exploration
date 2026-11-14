import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AppChrome from '../../components/AppChrome';
import { theme } from '../../theme/tokens';
import type { LobbyMode, LobbyPreview } from './types';

type PersonalLobbiesScreenProps = {
  mode: LobbyMode;
  lobbies: LobbyPreview[];
  onSelectMode(mode: LobbyMode): void;
  onCreateLobby?: () => void;
  onJoinLobby?: () => void;
  onOpenLobby?: (lobby: LobbyPreview) => void;
};

const statusLabels = {
  inRoute: 'lobbies.inRoute',
  waiting: 'lobbies.waiting',
  slotOpen: 'lobbies.slotOpen',
} as const;

function LobbyCard({
  lobby,
  onOpenLobby,
}: {
  lobby: LobbyPreview;
  onOpenLobby?: (lobby: LobbyPreview) => void;
}) {
  const { t } = useTranslation();

  return (
    <View style={styles.lobbyCard}>
      <View style={styles.cardHeading}>
        <Text style={styles.lobbyTitle}>{lobby.title}</Text>
        <Text style={styles.status}>{t(statusLabels[lobby.status])}</Text>
      </View>
      <View style={styles.details}>
        <View style={styles.detail}>
          <MaterialIcons name={lobby.isGameMaster ? 'star' : 'person'} size={18} color={theme.colors.primaryContainer} />
          <Text style={styles.detailText}>
            {t(lobby.isGameMaster ? 'lobbies.gameMaster' : 'lobbies.invitedExplorer')}
          </Text>
        </View>
        <View style={styles.detail}>
          <MaterialIcons name="groups" size={18} color={theme.colors.primaryContainer} />
          <Text style={styles.detailText}>
            {t('lobbies.playerCount', { count: lobby.playerCount, capacity: lobby.capacity })}
          </Text>
        </View>
        {lobby.availability && (
          <View style={styles.availability}>
            <Text style={styles.availabilityText}>{t(`lobbies.${lobby.availability}`)}</Text>
          </View>
        )}
      </View>
      {lobby.inviteCode && (
        <Text style={styles.inviteCode}>{t('lobbies.inviteCode', { code: lobby.inviteCode })}</Text>
      )}
      <Pressable
        disabled={!onOpenLobby}
        onPress={onOpenLobby ? () => onOpenLobby(lobby) : undefined}
        style={({ pressed }) => [styles.enterButton, !onOpenLobby && styles.disabledButton, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ disabled: !onOpenLobby }}
      >
        <Text style={[styles.enterLabel, !onOpenLobby && styles.disabledLabel]}>{t('lobbies.enter')}</Text>
        <MaterialIcons name="arrow-forward" size={18} color={onOpenLobby ? theme.colors.surface : theme.colors.outline} />
      </Pressable>
    </View>
  );
}

export default function PersonalLobbiesScreen({
  mode,
  lobbies,
  onSelectMode,
  onCreateLobby,
  onJoinLobby,
  onOpenLobby,
}: PersonalLobbiesScreenProps) {
  const { t } = useTranslation();

  return (
    <AppChrome activeTab="lobbies">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heading}>
          <View style={styles.headingText}>
            <Text style={styles.title}>{t('lobbies.title')}</Text>
            <Text style={styles.subtitle}>{t('lobbies.subtitle')}</Text>
          </View>
          <Text style={styles.activeCount}>{t('lobbies.activeCount', { count: lobbies.length })}</Text>
        </View>

        <View style={styles.modeTabs}>
          {(['city', 'museum'] as const).map((tab) => {
            const selected = mode === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => onSelectMode(tab)}
                style={[styles.modeTab, selected && styles.selectedModeTab]}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.modeTabLabel, selected && styles.selectedModeTabLabel]}>
                  {t(tab === 'city' ? 'lobbies.cityTab' : 'lobbies.museumTab')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.inviteNotice}>
          <MaterialIcons name="vpn-key" size={18} color={theme.colors.primaryContainer} />
          <Text style={styles.inviteNoticeText}>{t('lobbies.directInvitesOnly')}</Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            disabled={!onCreateLobby}
            onPress={onCreateLobby}
            style={({ pressed }) => [styles.createButton, !onCreateLobby && styles.disabledButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !onCreateLobby }}
          >
            <MaterialIcons name="add" size={20} color={onCreateLobby ? theme.colors.surface : theme.colors.outline} />
            <Text style={[styles.createLabel, !onCreateLobby && styles.disabledLabel]}>{t('lobbies.create')}</Text>
          </Pressable>
          <Pressable
            disabled={!onJoinLobby}
            onPress={onJoinLobby}
            style={({ pressed }) => [styles.joinButton, !onJoinLobby && styles.disabledButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityState={{ disabled: !onJoinLobby }}
          >
            <MaterialIcons
              name="vpn-key"
              size={18}
              color={onJoinLobby ? theme.colors.primaryContainer : theme.colors.outline}
            />
            <Text style={[styles.joinLabel, !onJoinLobby && styles.disabledLabel]}>{t('lobbies.join')}</Text>
          </Pressable>
        </View>

        {lobbies.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons name="explore" size={36} color={theme.colors.primaryContainer} />
            <Text style={styles.emptyTitle}>{t('lobbies.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('lobbies.emptyBody')}</Text>
          </View>
        ) : (
          <View style={styles.lobbies}>
            {lobbies.map((lobby) => (
              <LobbyCard key={lobby.id} lobby={lobby} onOpenLobby={onOpenLobby} />
            ))}
          </View>
        )}
      </ScrollView>
    </AppChrome>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: theme.spacing.md, gap: theme.spacing.md },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  headingText: { flex: 1 },
  title: { color: theme.colors.text, fontFamily: 'Outfit_700Bold', fontSize: 26 },
  subtitle: { marginTop: 2, color: theme.colors.textSecondary, fontFamily: 'Inter_400Regular', fontSize: 13 },
  activeCount: {
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primaryFixed,
    color: theme.colors.primaryContainer,
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
  },
  modeTabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: theme.radii.control,
    backgroundColor: theme.colors.surfaceContainerLow,
  },
  modeTab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.control },
  selectedModeTab: { backgroundColor: theme.colors.surface, elevation: 1 },
  modeTabLabel: { color: theme.colors.textSecondary, fontFamily: 'Inter_700Bold', fontSize: 13 },
  selectedModeTabLabel: { color: theme.colors.primaryContainer },
  inviteNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: theme.radii.control,
    backgroundColor: theme.colors.surface,
  },
  inviteNoticeText: { color: theme.colors.textSecondary, fontFamily: 'Inter_500Medium', fontSize: 12 },
  actions: { flexDirection: 'row', gap: theme.spacing.sm },
  createButton: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primaryContainer,
  },
  createLabel: { color: theme.colors.surface, fontFamily: 'Inter_700Bold', fontSize: 12 },
  joinButton: {
    flex: 1,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
  },
  joinLabel: { color: theme.colors.primaryContainer, fontFamily: 'Inter_700Bold', fontSize: 12 },
  disabledButton: { backgroundColor: theme.colors.surfaceContainerLow, borderColor: theme.colors.border },
  disabledLabel: { color: theme.colors.outline },
  pressed: { opacity: 0.85 },
  lobbies: { gap: theme.spacing.md },
  lobbyCard: {
    padding: theme.spacing.md,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
    shadowColor: theme.colors.text,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.spacing.sm },
  lobbyTitle: { flex: 1, color: theme.colors.text, fontFamily: 'Outfit_700Bold', fontSize: 17 },
  status: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceContainerLow,
    color: theme.colors.primaryContainer,
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
  },
  details: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm, marginTop: 12 },
  detail: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detailText: { color: theme.colors.textSecondary, fontFamily: 'Inter_500Medium', fontSize: 12 },
  availability: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primaryFixed,
  },
  availabilityText: { color: theme.colors.primaryContainer, fontFamily: 'Inter_700Bold', fontSize: 10 },
  inviteCode: { marginTop: 12, color: theme.colors.textSecondary, fontFamily: 'Inter_500Medium', fontSize: 12 },
  enterButton: {
    minHeight: 44,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.primaryContainer,
  },
  enterLabel: { color: theme.colors.surface, fontFamily: 'Inter_700Bold', fontSize: 12 },
  emptyState: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
  },
  emptyTitle: { color: theme.colors.text, fontFamily: 'Outfit_700Bold', fontSize: 18 },
  emptyBody: { color: theme.colors.textSecondary, fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
});
