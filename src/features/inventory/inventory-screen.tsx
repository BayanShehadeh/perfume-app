import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Package, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  Chip,
  EmptyState,
  Header,
  IconButton,
  Screen,
  SegmentedControl,
  tabScreenEdges,
} from '@/components/ui';
import type { MaterialWithStock } from '@/db/repositories';
import { stockStatus } from '@/domain/stock';
import { useCurrentShop } from '@/features/shop/use-shop';
import { useTheme } from '@/theme';

import { MaterialRow } from './components/material-row';
import { useMaterials } from './use-inventory';

type Section = 'materials' | 'packaging';
type Filter = 'active' | 'low' | 'archived';

const matches = (material: MaterialWithStock, view: Section, filter: Filter) => {
  if ((material.kind === 'packaging') !== (view === 'packaging')) return false;
  if (filter === 'archived') return material.archivedAt !== null;
  if (material.archivedAt) return false;
  return (
    filter === 'active' ||
    stockStatus(material.onHandMilli, material.lowStockThresholdMilli) !== 'ok'
  );
};

/** S17 — SPEC §6.3. */
export function InventoryScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { shop } = useCurrentShop();
  const materials = useMaterials(shop?.id ?? '');
  const [view, setView] = useState<Section>('materials');
  const [filter, setFilter] = useState<Filter>('active');

  const visible = materials.filter((material) => matches(material, view, filter));
  const toggle = (next: Filter) => setFilter(filter === next ? 'active' : next);

  const isPackaging = view === 'packaging';
  const addLabel = isPackaging ? t('inventory.addPackaging') : t('inventory.addMaterial');
  const add = () => router.push({ pathname: '/material/form', params: { view } });

  return (
    <Screen edges={tabScreenEdges} scroll={false} contentStyle={styles.screen}>
      <View style={{ gap: theme.spacing.md, paddingBottom: theme.spacing.md }}>
        <Header title={t('tabs.inventory')}>
          <IconButton icon={Plus} accessibilityLabel={addLabel} onPress={add} />
        </Header>
        <SegmentedControl
          accessibilityLabel={t('inventory.view')}
          options={[
            { value: 'materials', label: t('inventory.materials') },
            { value: 'packaging', label: t('inventory.packaging') },
          ]}
          value={view}
          onChange={setView}
        />
        <View style={[styles.filters, { gap: theme.spacing.xs }]}>
          <Chip
            label={t('inventory.lowStock')}
            selected={filter === 'low'}
            onPress={() => toggle('low')}
          />
          <Chip
            label={t('inventory.archived')}
            selected={filter === 'archived'}
            onPress={() => toggle('archived')}
          />
        </View>
      </View>

      {visible.length === 0 ? (
        <InventoryEmpty view={view} filter={filter} addLabel={addLabel} onAdd={add} />
      ) : (
        <FlashList
          data={visible}
          keyExtractor={(material) => material.id}
          renderItem={({ item }) => (
            <View style={{ paddingBottom: theme.spacing.sm }}>
              <MaterialRow
                material={item}
                onPress={() => router.push({ pathname: '/material/[id]', params: { id: item.id } })}
              />
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Screen>
  );
}

type InventoryEmptyProps = { view: Section; filter: Filter; addLabel: string; onAdd: () => void };

function InventoryEmpty({ view, filter, addLabel, onAdd }: InventoryEmptyProps) {
  const { t } = useTranslation();

  if (filter !== 'active') {
    const key = filter === 'low' ? 'emptyLow' : 'emptyArchived';
    return (
      <EmptyState
        icon={Package}
        title={t(`inventory.${key}`)}
        message={t(`inventory.${key}Body`)}
      />
    );
  }
  const key = view === 'packaging' ? 'emptyPackaging' : 'emptyMaterials';
  return (
    <EmptyState
      icon={Package}
      title={t(`inventory.${key}`)}
      message={t(`inventory.${key}Body`)}
      actionLabel={addLabel}
      onAction={onAdd}
    />
  );
}

const styles = StyleSheet.create({
  // The list scrolls under the tab bar, so it needs no space below.
  screen: { paddingBottom: 0 },
  filters: { flexDirection: 'row', flexWrap: 'wrap' },
});
