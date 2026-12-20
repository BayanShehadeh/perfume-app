import { CircleExclamationPoint } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './button';
import { iconStrokeWidth } from './icon';
import { Text } from './text';

export type ErrorStateProps = {
  title: string;
  /** Plain-language explanation; never a technical message (SPEC §6.5). */
  message: string;
  retryLabel: string;
  onRetry: () => void;
};

export function ErrorState({ title, message, retryLabel, onRetry }: ErrorStateProps) {
  const theme = useTheme();

  return (
    <View style={[styles.root, { gap: theme.spacing.md }]}>
      <CircleExclamationPoint size={40} color={theme.colors.danger} strokeWidth={iconStrokeWidth} />
      <Text variant="h2" align="center">
        {title}
      </Text>
      <Text color="textMuted" align="center">
        {message}
      </Text>
      <Button title={retryLabel} onPress={onRetry} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  button: { alignSelf: 'center' },
});
