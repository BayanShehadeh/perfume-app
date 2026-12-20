import '@/i18n';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ErrorState, Screen } from '@/components/ui';
import { useDatabase } from '@/db/use-database';
import { useCurrentShop } from '@/features/shop/use-shop';
import { fontAssets, useTheme } from '@/theme';

// Keep the native splash screen visible until fonts and data are ready,
// so text never flashes in the system font.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const { status, retry } = useDatabase();

  useEffect(() => {
    if (fontError) {
      // TODO(M9): report to Sentry. The app still works with system fonts.
      console.error('Failed to load fonts', fontError);
    }
  }, [fontError]);

  if ((!fontsLoaded && !fontError) || status === 'loading') return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="dark" />
      {status === 'ready' ? <RootNavigator onRetry={retry} /> : <StartupError onRetry={retry} />}
    </GestureHandlerRootView>
  );
}

/** Shows onboarding until a shop exists, then the app. */
function RootNavigator({ onRetry }: { onRetry: () => void }) {
  const theme = useTheme();
  const { shop, error } = useCurrentShop();

  useEffect(() => {
    if (shop !== undefined) SplashScreen.hideAsync();
  }, [shop]);

  if (error) return <StartupError onRetry={onRetry} />;
  if (shop === undefined) return null;

  const screenOptions = {
    headerShown: false,
    contentStyle: { backgroundColor: theme.colors.background },
  };

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Protected guard={shop !== null}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={shop === null}>
        <Stack.Screen name="(onboarding)/welcome" />
        <Stack.Screen name="(onboarding)/shop-setup" />
      </Stack.Protected>
    </Stack>
  );
}

function StartupError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <Screen contentStyle={{ flexGrow: 1 }}>
      <ErrorState
        title={t('startup.errorTitle')}
        message={t('startup.errorMessage')}
        retryLabel={t('common.retry')}
        onRetry={onRetry}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
