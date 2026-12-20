import { Tabs } from 'expo-router/js-tabs';
import { FlaskConical, House, Package, Plus, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { iconSizes, iconStrokeWidth, type IconComponent } from '@/components/ui';
import { useTheme } from '@/theme';

/** Phone navigation — SPEC §6.1. The tablet navigation rail comes in M8. */
export function AppTabs() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: { fontFamily: theme.fonts.medium, fontSize: 12 },
        tabBarLabelPosition: 'below-icon',
        tabBarIconStyle: styles.icon,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home'), tabBarIcon: tabIcon(House) }} />
      <Tabs.Screen
        name="formulas"
        options={{ title: t('tabs.formulas'), tabBarIcon: tabIcon(FlaskConical) }}
      />
      <Tabs.Screen
        name="sell"
        options={{ title: t('tabs.sell'), tabBarIcon: () => <SellIcon /> }}
      />
      <Tabs.Screen
        name="customers"
        options={{ title: t('tabs.customers'), tabBarIcon: tabIcon(Users) }}
      />
      <Tabs.Screen
        name="inventory"
        options={{ title: t('tabs.inventory'), tabBarIcon: tabIcon(Package) }}
      />
    </Tabs>
  );
}

function tabIcon(Icon: IconComponent) {
  return function TabIcon({ focused }: { focused: boolean }) {
    const { colors } = useTheme();
    return (
      <Icon
        size={iconSizes.lg}
        color={focused ? colors.primary : colors.textMuted}
        strokeWidth={iconStrokeWidth}
      />
    );
  };
}

/** Selling is the main action, so its tab always stands out. */
function SellIcon() {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.sell,
        { backgroundColor: theme.colors.primary, borderRadius: theme.radii.full },
      ]}
    >
      <Plus size={iconSizes.lg} color={theme.colors.onPrimary} strokeWidth={2.25} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 56, height: 32 },
  sell: { width: 56, height: 32, alignItems: 'center', justifyContent: 'center' },
});
