import { useTranslation } from 'react-i18next';

import {
  EmptyState,
  Screen,
  ScreenTitle,
  tabScreenEdges,
  type IconComponent,
} from '@/components/ui';

export type ComingSoonScreenProps = {
  section: 'sell' | 'customers';
  icon: IconComponent;
};

/** Temporary content for a tab whose real screen is not built yet. */
export function ComingSoonScreen({ section, icon }: ComingSoonScreenProps) {
  const { t } = useTranslation();

  return (
    <Screen edges={tabScreenEdges} contentStyle={{ flexGrow: 1 }}>
      <ScreenTitle title={t(`tabs.${section}`)} />
      <EmptyState icon={icon} title={t('comingSoon.title')} message={t(`comingSoon.${section}`)} />
    </Screen>
  );
}
