import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

/** Short, thin gold line under a title. Decoration only. */
export function AccentRule() {
  const theme = useTheme();
  return <View style={[styles.rule, { backgroundColor: theme.colors.accent }]} />;
}

const styles = StyleSheet.create({
  rule: { width: 40, height: 1 },
});
