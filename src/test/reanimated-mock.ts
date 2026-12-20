import { useState } from 'react';
import { ScrollView, View } from 'react-native';

/**
 * Tests only. Reanimated's own mock fails to load with Expo SDK 58, and the Expo Router
 * test library then replaces the package with an empty object. This has the parts we use.
 */
const Animated = {
  View,
  ScrollView,
  createAnimatedComponent: <T>(component: T) => component,
};

export default Animated;
export const useAnimatedRef = () => ({ current: null });

// Animations jump to their end.
const identity = (value: number) => value;
export const Easing = { linear: identity, cubic: identity, inOut: () => identity };
export const ReduceMotion = { Never: 'never' };
export const useReducedMotion = () => false;
export const useAnimatedStyle = <T>(style: () => T) => style();
export const useAnimatedProps = useAnimatedStyle;
export const withTiming = (
  value: number,
  _config: unknown,
  callback?: (finished: boolean) => void,
) => {
  callback?.(true);
  return value;
};
export const withDelay = (_delay: number, value: number) => value;
export const useSharedValue = (initial: number) => {
  const [shared] = useState(() => {
    let value = initial;
    return { get: () => value, set: (next: number) => void (value = next) };
  });
  return shared;
};
