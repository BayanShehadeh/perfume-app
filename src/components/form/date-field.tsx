import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { iconSizes, iconStrokeWidth, Text } from '@/components/ui';
import { formatDate } from '@/lib/format';
import { useTheme } from '@/theme';

export type DateFieldProps = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date;
};

export function DateField({ label, value, onChange, maximumDate }: DateFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text variant="bodyStrong">{label}</Text>
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          mode="date"
          display="compact"
          value={value}
          maximumDate={maximumDate}
          accentColor={theme.colors.primary}
          onValueChange={(_, date) => onChange(date)}
          style={styles.picker}
        />
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${formatDate(value)}`}
          onPress={() => setOpen(true)}
          style={[
            styles.field,
            {
              minHeight: theme.minTouchTarget,
              gap: theme.spacing.xs,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radii.sm,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface,
            },
          ]}
        >
          <Calendar
            size={iconSizes.md}
            color={theme.colors.textMuted}
            strokeWidth={iconStrokeWidth}
          />
          <Text tabular>{formatDate(value)}</Text>
        </Pressable>
      )}
      {open && (
        <DateTimePicker
          mode="date"
          value={value}
          maximumDate={maximumDate}
          onValueChange={(_, date) => {
            setOpen(false);
            onChange(date);
          }}
          onDismiss={() => setOpen(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { alignSelf: 'flex-start' },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
});
