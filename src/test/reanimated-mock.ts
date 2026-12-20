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
