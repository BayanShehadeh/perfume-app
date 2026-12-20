import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { IconButton } from './icon-button';
import { ScreenTitle } from './screen-title';

export type HeaderProps = {
  /** Leave it out when the page shows its title lower down. */
  title?: string;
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
      {title ? <ScreenTitle title={title} style={styles.title} /> : <View style={styles.title} />}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
});
