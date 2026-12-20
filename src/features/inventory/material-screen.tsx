import { router, useLocalSearchParams } from 'expo-router';
import { Package, Pencil } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { Button, Card, Chip, EmptyState, Header, IconButton, Screen, Text } from '@/components/ui';
import { inventoryRepository, shopRepository, type MaterialWithStock } from '@/db/repositories';
import type { StockMovement } from '@/db/schema';
import { useBottleSizes } from '@/features/shop/use-shop';
import { formatDate, formatMicros, formatMl } from '@/lib/format';
import { useFormatQuantity } from '@/lib/use-format-quantity';
import { useTheme } from '@/theme';

import { StockIndicator } from './components/stock-indicator';
import { useFormulaCount, useMaterial, useMovements } from './use-inventory';

/** S18 — SPEC §6.3. */
export function MaterialScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const material = useMaterial(id);

  if (!material) {
    return (
      <Screen contentStyle={styles.grow}>
        <Header title="" onBack={router.back} backLabel={t('common.back')} />
        <EmptyState icon={Package} title={t('common.notFound')} message="" />
      </Screen>
    );
  }
  return <MaterialDetails material={material} />;
}

function MaterialDetails({ material }: { material: MaterialWithStock }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const formatQuantity = useFormatQuantity();
  const formulaCount = useFormulaCount(material.id);
  const { id, unit, unitCostMicros } = material;

  const confirmArchive = () =>
    Alert.alert(t('material.archiveTitle', { name: material.name }), t('material.archiveBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('material.archive'),
        style: 'destructive',
        onPress: () => inventoryRepository.setArchived(id, true),
      },
    ]);

  return (
    <Screen>
      <View style={{ gap: theme.spacing.lg }}>
        <Header title={material.name} onBack={router.back} backLabel={t('common.back')}>
          <IconButton
            icon={Pencil}
            accessibilityLabel={t('common.edit')}
            onPress={() => router.push({ pathname: '/material/form', params: { id } })}
          />
        </Header>

        {material.archivedAt && <Text color="textMuted">{t('material.archivedNote')}</Text>}

        <Card>
          <View style={{ gap: theme.spacing.md }}>
            <View style={{ gap: theme.spacing.xxs }}>
              <Text variant="small" color="textMuted">
                {t('material.onHand')}
              </Text>
              <Text variant="pour" tabular>
                {formatQuantity(material.onHandMilli, unit)}
              </Text>
              <StockIndicator {...material} />
              {material.onHandMilli < 0 && (
                <Text variant="small" color="textMuted">
                  {t('material.negativeHint')}
                </Text>
              )}
            </View>

            <Fact
              label={t('material.averageCost')}
              value={
                unitCostMicros === null
                  ? t('inventory.costUnknown')
                  : t('inventory.costPer', {
                      cost: formatMicros(unitCostMicros),
                      unit: t(`units.${unit}`),
                    })
              }
              hint={unitCostMicros === null ? t('material.costHint') : undefined}
            />
            <Fact
              label={t('material.lowStockLimit')}
              value={formatQuantity(material.lowStockThresholdMilli, unit)}
            />
            {material.kind !== 'packaging' && (
              <Fact
                label={t('material.usedIn')}
                value={t('material.formulas', { count: formulaCount })}
              />
            )}
          </View>
        </Card>

        {material.kind === 'packaging' && !material.archivedAt && (
          <BottleSizes material={material} />
        )}

        {material.archivedAt ? (
          <Button
            title={t('material.restore')}
            fullWidth
            onPress={() => inventoryRepository.setArchived(id, false)}
          />
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            <Button
              title={t('material.recordPurchase')}
              fullWidth
              onPress={() => router.push({ pathname: '/material/purchase', params: { id } })}
            />
            <Button
              title={t('material.adjustStock')}
              variant="secondary"
              fullWidth
              onPress={() => router.push({ pathname: '/material/adjust', params: { id } })}
            />
          </View>
        )}

        <History material={material} />

        {!material.archivedAt && (
          <Button title={t('material.archive')} variant="ghost" onPress={confirmArchive} />
        )}
      </View>
    </Screen>
  );
}

function Fact({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <View>
      <Text variant="small" color="textMuted">
        {label}
      </Text>
      <Text variant="bodyStrong" tabular>
        {value}
      </Text>
      {hint && (
        <Text variant="small" color="textMuted">
          {hint}
        </Text>
      )}
    </View>
  );
}

/** Links a bottle to the sizes it is used for, so its cost enters their price. */
function BottleSizes({ material }: { material: MaterialWithStock }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const sizes = useBottleSizes(material.shopId);

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text variant="h2">{t('material.sizes')}</Text>
      <Text variant="small" color="textMuted">
        {t('material.sizesHint')}
      </Text>
      <View style={[styles.sizes, { gap: theme.spacing.xs }]}>
        {sizes.map((size) => {
          const selected = size.packagingMaterialId === material.id;
          return (
            <Chip
              key={size.id}
              label={formatMl(size.volumeMlMilli)}
              selected={selected}
              onPress={() => shopRepository.linkBottle(size.id, selected ? null : material.id)}
            />
          );
        })}
      </View>
    </View>
  );
}

function History({ material }: { material: MaterialWithStock }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const movements = useMovements(material.id);
  const cancelledIds = new Set(movements.map((movement) => movement.reversesMovementId));

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text variant="h2">{t('material.history')}</Text>
      {movements.length === 0 ? (
        <Text color="textMuted">{t('material.noHistory')}</Text>
      ) : (
        movements.map((movement) => (
          <MovementRow
            key={movement.id}
            movement={movement}
            unit={material.unit}
            cancelled={cancelledIds.has(movement.id)}
          />
        ))
      )}
    </View>
  );
}

type MovementRowProps = {
  movement: StockMovement;
  unit: MaterialWithStock['unit'];
  cancelled: boolean;
};

function MovementRow({ movement, unit, cancelled }: MovementRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const formatQuantity = useFormatQuantity();
  const { quantityMilli, totalCostMicros } = movement;

  const details = [
    formatDate(movement.occurredAt),
    totalCostMicros !== null && formatMicros(totalCostMicros),
    movement.supplier,
  ].filter(Boolean);
  const name = movement.reversesMovementId
    ? t('movements.purchaseCancelled')
    : t(`movements.${movement.type}`);

  const confirmCancel = () =>
    Alert.alert(t('material.cancelTitle'), t('material.cancelBody'), [
      { text: t('material.keepPurchase'), style: 'cancel' },
      {
        text: t('material.cancelPurchase'),
        style: 'destructive',
        onPress: () => inventoryRepository.cancelPurchase(movement.id),
      },
    ]);

  return (
    <View
      style={{
        gap: theme.spacing.xs,
        paddingBottom: theme.spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.border,
      }}
    >
      <View accessible style={[styles.movement, { gap: theme.spacing.sm }]}>
        <View style={styles.movementMain}>
          <Text variant="bodyStrong">{name}</Text>
          <Text variant="small" color="textMuted" tabular>
            {details.join(' · ')}
          </Text>
          {movement.note && <Text variant="small">{movement.note}</Text>}
          {cancelled && (
            <Text variant="small" color="danger">
              {t('material.cancelled')}
            </Text>
          )}
        </View>
        <Text
          variant="bodyStrong"
          color={cancelled ? 'textMuted' : quantityMilli > 0 ? 'success' : 'text'}
          style={cancelled && styles.cancelled}
          tabular
        >
          {quantityMilli > 0 && '+'}
          {formatQuantity(quantityMilli, unit)}
        </Text>
      </View>
      {movement.type === 'purchase' && !cancelled && (
        <Button
          title={t('material.cancelPurchase')}
          variant="ghost"
          size="sm"
          onPress={confirmCancel}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flexGrow: 1 },
  sizes: { flexDirection: 'row', flexWrap: 'wrap' },
  movement: { flexDirection: 'row', alignItems: 'center' },
  movementMain: { flex: 1 },
  cancelled: { textDecorationLine: 'line-through' },
});
