import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/ui';
import { useTheme } from '@/theme';

import { PerfumeBottle, progress } from './perfume-bottle';

// Handled here: the system setting would also remove the pause and the soft change to the app.
const reduceMotion = ReduceMotion.Never;

/** Everything is drawn and still from here on. */
const SETTLED = 1850;
/** How long the finished drawing stays. */
const HOLD = 400;

type IntroProps = {
  /** The drawing is complete or was skipped: the app can be built below it. */
  onDrawn: () => void;
  /** The app is there. Until then the finished drawing stays on the screen. */
  leaving: boolean;
  onFinish: () => void;
};

/** S01 — SPEC §6.2. The opening animation; a tap skips it. */
export function Intro({ onDrawn, leaving, onFinish }: IntroProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  // With reduced motion the finished drawing is there from the start.
  const time = useSharedValue(reducedMotion ? SETTLED : 0);
  const opacity = useSharedValue(1);
  // Remembered from the tap: the drawing can end while the app is still being built.
  const skipped = useRef(false);

  useEffect(() => {
    const duration = SETTLED - time.get();
    time.set(
      withTiming(SETTLED, { duration, easing: Easing.linear, reduceMotion }, (finished) => {
        if (finished) scheduleOnRN(onDrawn);
      }),
    );
  }, [time, onDrawn]);

  useEffect(() => {
    if (!leaving) return;
    const fadeOut = withTiming(0, { duration: theme.durations.normal, reduceMotion }, () =>
      scheduleOnRN(onFinish),
    );
    opacity.set(withDelay(skipped.current ? 0 : HOLD, fadeOut, reduceMotion));
  }, [leaving, opacity, onFinish, theme]);

  const skip = () => {
    skipped.current = true;
    onDrawn();
  };

  const fade = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const name = useAnimatedStyle(() => {
    const shown = progress(time.get(), 1350, SETTLED);
    return { opacity: shown, transform: [{ translateY: 12 * (1 - shown) }] };
  });
  const rule = useAnimatedStyle(() => ({
    transform: [{ scaleX: progress(time.get(), 1400, SETTLED) }],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.primary }, fade]}
      // The native splash has the same color, so the change cannot be seen.
      onLayout={() => SplashScreen.hide()}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.appName')}
        accessibilityHint={t('intro.skip')}
        onPress={skip}
        style={[styles.content, { gap: theme.spacing.lg }]}
      >
        <PerfumeBottle time={time} width={Math.min(Math.min(width, height) * 0.45, 240)} />
        <Animated.View style={name}>
          <Text variant="display" color="onPrimary" maxFontSizeMultiplier={1.3} style={styles.word}>
            {t('common.appName')}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.rule, { backgroundColor: theme.colors.accent }, rule]} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  word: { fontSize: 44, lineHeight: 60 },
  rule: { width: 64, height: 1 },
});
