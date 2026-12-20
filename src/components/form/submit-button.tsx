import { useTranslation } from 'react-i18next';

import { Button, Text } from '@/components/ui';

type SubmitButtonProps = { failed: boolean; onPress: () => void };

/** Save button of a form, with the message shown when saving failed. */
export function SubmitButton({ failed, onPress }: SubmitButtonProps) {
  const { t } = useTranslation();
  return (
    <>
      {failed && (
        <Text color="danger" accessibilityRole="alert">
          {t('common.saveFailed')}
        </Text>
      )}
      <Button title={t('common.save')} fullWidth onPress={onPress} />
    </>
  );
}
