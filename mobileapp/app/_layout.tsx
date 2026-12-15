import { Inter_400Regular, Inter_500Medium, Inter_700Bold } from '@expo-google-fonts/inter';
import { Outfit_400Regular, Outfit_500Medium, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import AppChrome from '../src/components/AppChrome';
import { chromeStyles } from '../src/components/AppChrome.styles';
import '../src/i18n';
import { useAuthStore } from '../src/stores/authStore';

export default function RootLayout() {
  const account = useAuthStore((state) => state.account);
  const pathname = usePathname();
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
  });
  if (fontError) throw fontError;
  if (!fontsLoaded) return null;
  const screens = (
    <Stack screenOptions={{ headerShown: false, contentStyle: chromeStyles.screen }}>
      <Stack.Protected guard={!account}>
        <Stack.Screen name="login" />
      </Stack.Protected>
      <Stack.Protected guard={!!account}>
        <Stack.Screen name="index" />
        <Stack.Screen name="lobbies/index" />
        <Stack.Screen name="lobbies/create" />
        <Stack.Screen name="lobbies/join" />
        <Stack.Screen name="lobbies/lobby" />
        <Stack.Screen name="lobbies/settings/[gameId]" />
        <Stack.Screen name="archive" />
        <Stack.Screen name="play/threads" />
        <Stack.Screen name="play/clue" />
        <Stack.Screen name="play/follow-ups" />
        <Stack.Screen name="play/finish" />
        <Stack.Screen name="preview/lobby" />
        <Stack.Screen name="preview/threads" />
        <Stack.Screen name="preview/clue" />
        <Stack.Screen name="preview/follow-ups" />
        <Stack.Screen name="preview/finish" />
      </Stack.Protected>
    </Stack>
  );
  const activeTab = pathname.startsWith('/archive')
    ? 'archive'
    : pathname.startsWith('/lobbies') || pathname.startsWith('/preview') || pathname.startsWith('/play')
      ? 'lobbies'
      : 'explore';
  return account ? (
    <AppChrome activeTab={activeTab}>
      {screens}
    </AppChrome>
  ) : screens;
}
