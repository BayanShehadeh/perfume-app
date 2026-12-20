import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

/** Everything that needs a shop. The root layout only opens it once one exists. */
export default function AppLayout() {
  const theme = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="material/adjust"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: [0.65, 1],
          sheetCornerRadius: theme.radii.xl,
          sheetGrabberVisible: true,
          contentStyle: { backgroundColor: theme.colors.surface },
        }}
      />
    </Stack>
  );
}
