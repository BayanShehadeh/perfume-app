import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Button } from './button';
import { iconStrokeWidth, type IconComponent } from './icon';
import { Text } from './text';

export type EmptyStateProps = {
  icon: IconComponent;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon: Icon, title, message, actionLabel, onAction }: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View style={[styles.root, { gap: theme.spacing.sm }]}>
      <View
        style={[
          styles.icon,
          { backgroundColor: theme.colors.primarySoft, borderRadius: theme.radii.full },
        ]}
      >
        <Icon size={40} color={theme.colors.primary} strokeWidth={iconStrokeWidth} />
      </View>
      <Text variant="h2" align="center">
        {title}
      </Text>
      <Text color="textMuted" align="center">
        {message}
      </Text>
      {actionLabel && <Button title={actionLabel} onPress={onAction} style={styles.action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  action: { alignSelf: 'center' },
  icon: { width: 88, height: 88, alignItems: 'center', justifyContent: 'center' },
});
