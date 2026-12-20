import { router, useLocalSearchParams } from 'expo-router';
import { FlaskConical, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { ChoiceChips } from '@/components/form/choice-chips';
import { Button, Card, EmptyState, Header, IconButton, Screen, Text } from '@/components/ui';
import { formulaRepository, type FormulaWithLines } from '@/db/repositories';
import type { Shop } from '@/db/schema';
import { compareFormulas } from '@/domain/formula';
import { useCurrentShop } from '@/features/shop/use-shop';
import { formatMl, formatPercent } from '@/lib/format';
import { useTheme } from '@/theme';

import { FormulaImage } from './components/formula-image';
import { useBottleQuote } from './use-bottle-quote';
import { Recipe } from './components/recipe';
import { toRecipe, useFormulas, useRecipeMaterials } from './use-formulas';

/** S08 — SPEC §6.3. */
export function FormulaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { shop } = useCurrentShop();
  const formulas = useFormulas(shop?.id ?? '');
  const formula = formulas.find((item) => item.id === id);

  if (!shop || !formula) {
    return (
      <Screen contentStyle={styles.grow}>
        <Header title="" onBack={router.back} backLabel={t('common.back')} />
        <EmptyState icon={FlaskConical} title={t('common.notFound')} message="" />
      </Screen>
    );
  }
  return <FormulaDetails shop={shop} formula={formula} formulas={formulas} />;
}

type FormulaDetailsProps = { shop: Shop; formula: FormulaWithLines; formulas: FormulaWithLines[] };

function FormulaDetails({ shop, formula, formulas }: FormulaDetailsProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { id, name } = formula;
  const [volumeMilli, setVolumeMilli] = useState(formula.referenceVolumeMlMilli);
  const quote = useBottleQuote(shop, formula, volumeMilli);
  const parent = formulas.find((item) => item.id === formula.parentFormulaId);

  const confirmArchive = () =>
    Alert.alert(t('formula.archiveTitle', { name }), t('formula.archiveBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('formula.archive'),
        style: 'destructive',
        onPress: () => formulaRepository.setArchived(id, true),
      },
    ]);

  return (
    <Screen>
      <View style={{ gap: theme.spacing.lg }}>
        <Header title={name} onBack={router.back} backLabel={t('common.back')}>
          {!formula.archivedAt && (
            <IconButton
              icon={Pencil}
              accessibilityLabel={t('common.edit')}
              onPress={() => router.push({ pathname: '/formula/form', params: { id } })}
            />
          )}
        </Header>

        {formula.archivedAt && <Text color="textMuted">{t('formula.archivedNote')}</Text>}

        <View style={[styles.summary, { gap: theme.spacing.md }]}>
          <FormulaImage imageUri={formula.imageUri} size={96} />
          <View style={styles.main}>
            <Text variant="bodyStrong">{t(`formulas.${formula.type}`)}</Text>
            {formula.customerName && (
              <Text variant="h3" color="primary">
                {formula.customerName}
              </Text>
            )}
            <Text variant="small" color="textMuted" tabular>
              {t('formula.margin', { margin: formatPercent(quote.marginBp) })}
            </Text>
          </View>
        </View>

        <ChoiceChips
          label={t('formula.size')}
          options={quote.volumes.map((value) => ({ value, label: formatMl(value) }))}
          value={volumeMilli}
          onChange={setVolumeMilli}
        />

        <Recipe quote={quote} volumeMilli={volumeMilli} />

        {formula.notes && (
          <View style={{ gap: theme.spacing.xxs }}>
            <Text variant="h2">{t('formula.notes')}</Text>
            <Text>{formula.notes}</Text>
          </View>
        )}

        {formula.type === 'house' && (
          <Versions
            versions={formulas.filter((item) => item.parentFormulaId === id && !item.archivedAt)}
          />
        )}
        {parent && <Changes formula={formula} parent={parent} />}

        {formula.archivedAt ? (
          <Button
            title={t('formula.restore')}
            fullWidth
            onPress={() => formulaRepository.setArchived(id, false)}
          />
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {formula.type === 'house' && (
              <Button
                title={t('formula.customize')}
                fullWidth
                onPress={() => router.push({ pathname: '/formula/form', params: { parentId: id } })}
              />
            )}
            <Button
              title={t('formula.duplicate')}
              variant="secondary"
              fullWidth
              onPress={() => router.push({ pathname: '/formula/form', params: { copyId: id } })}
            />
            <Button title={t('formula.archive')} variant="ghost" onPress={confirmArchive} />
          </View>
        )}
      </View>
    </Screen>
  );
}

function Versions({ versions }: { versions: FormulaWithLines[] }) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text variant="h2">{t('formula.versions')}</Text>
      {versions.length === 0 && <Text color="textMuted">{t('formula.noVersions')}</Text>}
      {versions.map(({ id, name, customerName }) => (
        <Card
          key={id}
          padding="sm"
          onPress={() => router.push({ pathname: '/formula/[id]', params: { id } })}
        >
          <Text variant="bodyStrong" color="primary">
            {customerName}
          </Text>
          <Text variant="small" color="textMuted">
            {name}
          </Text>
        </Card>
      ))}
    </View>
  );
}

/** How a customer's version differs from the house formula it came from. */
function Changes({ formula, parent }: { formula: FormulaWithLines; parent: FormulaWithLines }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const materials = useRecipeMaterials(formula.shopId);
  const changes = compareFormulas(toRecipe(parent, materials), toRecipe(formula, materials));

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text variant="h2">{t('formula.changes', { name: parent.name })}</Text>
      {changes.length === 0 && <Text color="textMuted">{t('formula.noChanges')}</Text>}
      {changes.map(({ material, fromBp, toBp }) => (
        <View key={material.id} accessible style={[styles.change, { gap: theme.spacing.sm }]}>
          <Text style={styles.main}>{material.name}</Text>
          <Text variant="bodyStrong" align="end" tabular>
            {fromBp === null
              ? `${t('formula.added')} · ${formatPercent(toBp ?? 0)}`
              : toBp === null
                ? `${t('formula.removed')} · ${formatPercent(fromBp)}`
                : t('formula.changed', { from: formatPercent(fromBp), to: formatPercent(toBp) })}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flexGrow: 1 },
  summary: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1 },
  change: { flexDirection: 'row', alignItems: 'center' },
});
