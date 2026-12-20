import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { FlaskConical, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import {
  Chip,
  EmptyState,
  Header,
  IconButton,
  Screen,
  SearchField,
  SegmentedControl,
  tabScreenEdges,
} from '@/components/ui';
import type { FormulaWithLines } from '@/db/repositories';
import { useCurrentShop } from '@/features/shop/use-shop';
import { useTheme } from '@/theme';

import { FormulaRow } from './components/formula-row';
import { useFormulas, useRecipeMaterials, type RecipeMaterials } from './use-formulas';

type FormulaType = FormulaWithLines['type'];

/** Searches the name, the customer and every material. `query` is trimmed and lower case. */
function matches(formula: FormulaWithLines, materials: RecipeMaterials, query: string) {
  const texts = [
    formula.name,
    formula.customerName,
    ...formula.lines.map((line) => materials.get(line.materialId)?.name),
  ];
  return texts.some((text) => text?.toLocaleLowerCase().includes(query));
}

/** S07 — SPEC §6.3. */
export function FormulasScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { shop } = useCurrentShop();
  const formulas = useFormulas(shop?.id ?? '');
  const materials = useRecipeMaterials(shop?.id ?? '');
  const [type, setType] = useState<FormulaType>('house');
  const [archived, setArchived] = useState(false);
  const [search, setSearch] = useState('');

  const query = search.trim().toLocaleLowerCase();
  const visible = formulas.filter(
    (formula) =>
      formula.type === type &&
      (formula.archivedAt !== null) === archived &&
      matches(formula, materials, query),
  );
  const add = () => router.push({ pathname: '/formula/form', params: { type } });

  return (
    <Screen edges={tabScreenEdges} scroll={false} contentStyle={styles.screen}>
      <View style={{ gap: theme.spacing.md, paddingBottom: theme.spacing.md }}>
        <Header title={t('tabs.formulas')}>
          <IconButton icon={Plus} accessibilityLabel={t('formulas.add')} onPress={add} />
        </Header>
        <SegmentedControl
          accessibilityLabel={t('formulas.type')}
          options={[
            { value: 'house', label: t('formulas.house') },
            { value: 'custom', label: t('formulas.custom') },
          ]}
          value={type}
          onChange={setType}
        />
        <SearchField label={t('formulas.search')} value={search} onChangeText={setSearch} />
        <View style={styles.filters}>
          <Chip
            label={t('formulas.archived')}
            selected={archived}
            onPress={() => setArchived(!archived)}
          />
        </View>
      </View>

      {visible.length === 0 ? (
        <FormulasEmpty type={type} archived={archived} searching={query !== ''} onAdd={add} />
      ) : (
        <FlashList
          data={visible}
          keyExtractor={(formula) => formula.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <View style={{ paddingBottom: theme.spacing.sm }}>
              <FormulaRow
                formula={item}
                materials={materials}
                onPress={() => router.push({ pathname: '/formula/[id]', params: { id: item.id } })}
              />
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </Screen>
  );
}

type FormulasEmptyProps = {
  type: FormulaType;
  archived: boolean;
  searching: boolean;
  onAdd: () => void;
};

function FormulasEmpty({ type, archived, searching, onAdd }: FormulasEmptyProps) {
  const { t } = useTranslation();

  if (searching || archived) {
    const key = searching ? 'noMatch' : 'emptyArchived';
    return (
      <EmptyState
        icon={FlaskConical}
        title={t(`formulas.${key}`)}
        message={t(`formulas.${key}Body`)}
      />
    );
  }
  const key = type === 'house' ? 'emptyHouse' : 'emptyCustom';
  return (
    <EmptyState
      icon={FlaskConical}
      title={t(`formulas.${key}`)}
      message={t(`formulas.${key}Body`)}
      actionLabel={t('formulas.add')}
      onAction={onAdd}
    />
  );
}

const styles = StyleSheet.create({
  // The list scrolls under the tab bar, so it needs no space below.
  screen: { paddingBottom: 0 },
  filters: { flexDirection: 'row' },
});
