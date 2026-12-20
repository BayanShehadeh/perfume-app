import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

export type ScreenProps = {
  children: ReactNode;
  /** Wrap content in a ScrollView. Defaults to true. */
  scroll?: boolean;
  /** Horizontal/vertical page padding. Defaults to true. */
  padded?: boolean;
  /** Safe-area edges to respect. Defaults to all. */
  edges?: Edge[];
  /**
   * Maximum content width, centred on wide screens (tablets).
   * Pass `null` for full-width layouts such as split views.
   */
  maxContentWidth?: number | null;
  contentStyle?: StyleProp<ViewStyle>;
};

/** For screens inside the tabs: the tab bar already covers the bottom edge. */
export const tabScreenEdges: Edge[] = ['top', 'left', 'right'];

const DEFAULT_MAX_WIDTH = 720;

/** Base page container: background, safe areas, padding and readable width. */
export function Screen({
  children,
  scroll = true,
  padded = true,
  edges = ['top', 'bottom', 'left', 'right'],
  maxContentWidth = DEFAULT_MAX_WIDTH,
  contentStyle,
}: ScreenProps) {
  const theme = useTheme();

  const innerStyle: StyleProp<ViewStyle> = [
    styles.inner,
    padded && { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.lg },
    maxContentWidth !== null && { maxWidth: maxContentWidth },
    contentStyle,
  ];

  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: theme.colors.background }]}>
      {scroll ? (
        // Android draws the app behind the keyboard; iOS is handled by the ScrollView insets.
        <KeyboardAvoidingView
          behavior={Platform.OS === 'android' ? 'padding' : undefined}
          style={styles.fill}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={innerStyle}>{children}</View>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[innerStyle, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  inner: { width: '100%', alignSelf: 'center' },
  fill: { flex: 1 },
});
