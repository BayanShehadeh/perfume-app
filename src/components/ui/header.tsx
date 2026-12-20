import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { IconButton } from './icon-button';
import { Text } from './text';

export type HeaderProps = {
  title: string;
  /** Shows a back button. `backLabel` names it for screen readers. */
  onBack?: () => void;
  backLabel?: string;
  /** Buttons at the end of the row. */
  children?: ReactNode;
};

export function Header({ title, onBack, backLabel = '', children }: HeaderProps) {
  const theme = useTheme();

  return (
    <View style={[styles.root, { gap: theme.spacing.xs, minHeight: theme.minTouchTarget }]}>
      {onBack && <IconButton icon={ArrowLeft} accessibilityLabel={backLabel} onPress={onBack} />}
      <Text variant="h1" style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
});
