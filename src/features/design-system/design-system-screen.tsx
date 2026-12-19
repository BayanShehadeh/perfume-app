import { Plus } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Screen, Text, TextField } from '@/components/ui';
import { useTheme, type ColorToken, type TypographyVariant } from '@/theme';

const swatches: ColorToken[] = [
  'primary',
  'primaryPressed',
  'primarySoft',
  'background',
  'surface',
  'border',
  'text',
  'textMuted',
  'accent',
  'success',
  'warning',
  'danger',
  'info',
];

const typeVariants: TypographyVariant[] = [
  'display',
  'h1',
  'h2',
  'h3',
  'body',
  'bodyStrong',
  'small',
  'caption',
  'pour',
];

/** Developer preview of every design token and base component (milestone M0). */
export function DesignSystemScreen() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Screen>
      <View style={{ gap: theme.spacing.xl }}>
        <View style={{ gap: theme.spacing.xs }}>
          <Text variant="display" color="primary">
            {t('common.appName')}
          </Text>
          <View style={[styles.accentRule, { backgroundColor: theme.colors.accent }]} />
          <Text variant="h2">{t('designSystem.title')}</Text>
          <Text color="textMuted">{t('designSystem.subtitle')}</Text>
        </View>

        <Section title={t('designSystem.colors')}>
          <View style={[styles.swatchGrid, { gap: theme.spacing.sm }]}>
            {swatches.map((token) => (
              <View key={token} style={[styles.swatch, { gap: theme.spacing.xxs }]}>
                <View
                  style={[
                    styles.swatchColor,
                    {
                      backgroundColor: theme.colors[token],
                      borderRadius: theme.radii.md,
                      borderColor: theme.colors.border,
                    },
                  ]}
                />
                <Text variant="caption" numberOfLines={1}>
                  {token}
                </Text>
                <Text variant="caption" color="textMuted" tabular>
                  {theme.colors[token]}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title={t('designSystem.typography')}>
          {typeVariants.map((variant) => (
            <View key={variant}>
              <Text variant="caption" color="textMuted">
                {variant} · {theme.typography[variant].fontSize}/
                {theme.typography[variant].lineHeight}
              </Text>
              <Text variant={variant} tabular>
                {t('designSystem.sampleText')}
              </Text>
            </View>
          ))}
        </Section>

        <Section title={t('designSystem.buttons')}>
          <Button title={t('designSystem.primary')} icon={Plus} onPress={() => {}} />
          <Button title={t('designSystem.secondary')} variant="secondary" onPress={() => {}} />
          <Button title={t('designSystem.ghost')} variant="ghost" onPress={() => {}} />
          <Button title={t('designSystem.danger')} variant="danger" onPress={() => {}} />
          <View style={[styles.row, { gap: theme.spacing.sm }]}>
            <Button title={t('designSystem.primary')} size="sm" onPress={() => {}} />
            <Button title={t('designSystem.disabled')} size="sm" disabled />
            <Button title={t('designSystem.loadingButton')} size="sm" loading />
          </View>
          <Button title={t('common.save')} fullWidth onPress={() => {}} />
        </Section>

        <Section title={t('designSystem.cards')}>
          <Card>
            <Text variant="h3">{t('designSystem.cardTitle')}</Text>
            <Text color="textMuted">{t('designSystem.cardBody')}</Text>
          </Card>
          <Card onPress={() => {}} accessibilityLabel={t('designSystem.cardTitle')}>
            <Text variant="h3">{t('designSystem.cardTitle')}</Text>
            <Text variant="pour" color="primary" tabular>
              $110.00
            </Text>
          </Card>
        </Section>

        <Section title={t('designSystem.fields')}>
          <TextField
            label={t('designSystem.fieldLabel')}
            placeholder={t('designSystem.fieldPlaceholder')}
            helperText={t('designSystem.fieldHelper')}
          />
          <TextField
            label={t('designSystem.fieldErrorLabel')}
            defaultValue="0"
            keyboardType="decimal-pad"
            error={t('designSystem.fieldError')}
          />
        </Section>
      </View>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.md }}>
      <Text variant="h3">{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  accentRule: { width: 48, height: 2 },
  swatchGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  // Three columns; maxWidth stops a lone last item stretching across the row.
  swatch: { flexBasis: '30%', flexGrow: 1, maxWidth: '32%' },
  swatchColor: { height: 56, borderWidth: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap' },
});
