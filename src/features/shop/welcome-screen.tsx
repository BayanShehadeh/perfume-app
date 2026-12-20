import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useTheme } from '@/theme';

/** S02 — SPEC §6.2. */
export function WelcomeScreen() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Screen contentStyle={[styles.content, { gap: theme.spacing.xxl }]}>
      <View style={[styles.intro, { gap: theme.spacing.md }]}>
        <Text variant="display" color="primary" align="center">
          {t('common.appName')}
        </Text>
        <View style={[styles.accentRule, { backgroundColor: theme.colors.accent }]} />
        <Text variant="h2" align="center">
          {t('common.tagline')}
        </Text>
        <Text color="textMuted" align="center">
          {t('welcome.body')}
        </Text>
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <Button title={t('welcome.setUp')} fullWidth onPress={() => router.push('/shop-setup')} />
        {/* TODO(M7): load the demo shop. */}
        <Button title={t('welcome.demo')} variant="secondary" fullWidth disabled />
        <Text variant="small" color="textMuted" align="center">
          {t('welcome.demoSoon')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center' },
  intro: { alignItems: 'center' },
  accentRule: { width: 48, height: 2 },
});
