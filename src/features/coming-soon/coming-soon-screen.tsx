import { useTranslation } from 'react-i18next';

import { EmptyState, Screen, tabScreenEdges, Text, type IconComponent } from '@/components/ui';

export type ComingSoonScreenProps = {
  section: 'formulas' | 'sell' | 'customers' | 'inventory';
  icon: IconComponent;
};

/** Temporary content for a tab whose real screen is not built yet. */
export function ComingSoonScreen({ section, icon }: ComingSoonScreenProps) {
  const { t } = useTranslation();

  return (
    <Screen edges={tabScreenEdges} contentStyle={{ flexGrow: 1 }}>
      <Text variant="h1">{t(`tabs.${section}`)}</Text>
      <EmptyState icon={icon} title={t('comingSoon.title')} message={t(`comingSoon.${section}`)} />
    </Screen>
  );
}
