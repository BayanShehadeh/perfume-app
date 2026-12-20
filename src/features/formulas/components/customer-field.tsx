import { UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, PickerModal, Text } from '@/components/ui';
import { customerRepository } from '@/db/repositories';
import { useTheme } from '@/theme';

import { useCustomers } from '../use-formulas';

type CustomerFieldProps = {
  shopId: string;
  value: string | null;
  onChange: (customerId: string) => void;
  error?: string;
};

/** Chooses a customer, or adds one by name. */
export function CustomerField({ shopId, value, onChange, error }: CustomerFieldProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const customers = useCustomers(shopId);
  const [open, setOpen] = useState(false);
  const selected = customers.find((customer) => customer.id === value);

  const select = (customerId: string) => {
    onChange(customerId);
    setOpen(false);
  };
  const exists = (name: string) =>
    customers.some((item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase());

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text variant="bodyStrong">{t('formulaForm.customer')}</Text>
      {selected && <Text variant="h3">{selected.name}</Text>}
      <Button
        title={selected ? t('formulaForm.changeCustomer') : t('formulaForm.chooseCustomer')}
        variant="secondary"
        onPress={() => setOpen(true)}
      />
      {error && (
        <Text variant="small" color="danger" accessibilityRole="alert">
          {error}
        </Text>
      )}

      {open && (
        <PickerModal
          title={t('formulaForm.chooseCustomer')}
          searchLabel={t('formulaForm.searchCustomers')}
          closeLabel={t('common.close')}
          emptyMessage={customers.length === 0 ? t('formulaForm.noCustomers') : ''}
          options={customers.map(({ id, name }) => ({ id, label: name }))}
          onSelect={select}
          onClose={() => setOpen(false)}
          renderAction={(name) =>
            name !== '' &&
            !exists(name) && (
              <Button
                title={t('formulaForm.addCustomer', { name })}
                icon={UserPlus}
                variant="secondary"
                onPress={() => select(customerRepository.createCustomer(shopId, name))}
              />
            )
          }
        />
      )}
    </View>
  );
}
