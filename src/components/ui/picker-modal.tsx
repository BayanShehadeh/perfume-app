import { X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/theme';

import { Header } from './header';
import { IconButton } from './icon-button';
import { Screen } from './screen';
import { SearchField } from './search-field';
import { Text } from './text';

export type PickerOption = { id: string; label: string; details?: string };

export type PickerModalProps = {
  title: string;
  searchLabel: string;
  closeLabel: string;
  options: PickerOption[];
  onSelect: (id: string) => void;
  onClose: () => void;
  /** Shown when nothing matches the search. */
  emptyMessage: string;
  /** Extra content above the list, such as a button that adds what was typed. */
  renderAction?: (query: string) => ReactNode;
};

/** Full-height list to choose one item, with search. Render it only while it is open. */
export function PickerModal({
  title,
  searchLabel,
  closeLabel,
  options,
  onSelect,
  onClose,
  emptyMessage,
  renderAction,
}: PickerModalProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const wanted = query.trim().toLocaleLowerCase();
  const visible = options.filter((option) => option.label.toLocaleLowerCase().includes(wanted));

  return (
    <Modal
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Screen scroll={false} contentStyle={styles.screen}>
        <KeyboardAvoidingView behavior="padding" style={[styles.fill, { gap: theme.spacing.md }]}>
          <Header title={title}>
            <IconButton icon={X} accessibilityLabel={closeLabel} onPress={onClose} />
          </Header>
          <SearchField label={searchLabel} value={query} onChangeText={setQuery} />
          {renderAction?.(query.trim())}
          <FlatList
            data={visible}
            keyExtractor={(option) => option.id}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text color="textMuted">{emptyMessage}</Text>}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={() => onSelect(item.id)}
                style={({ pressed }) => [
                  styles.option,
                  {
                    minHeight: theme.minTouchTarget,
                    paddingVertical: theme.spacing.sm,
                    borderBottomColor: theme.colors.border,
                  },
                  pressed && { backgroundColor: theme.colors.primarySoft },
                ]}
              >
                <Text variant="bodyStrong">{item.label}</Text>
                {item.details && (
                  <Text variant="small" color="textMuted" tabular>
                    {item.details}
                  </Text>
                )}
              </Pressable>
            )}
          />
        </KeyboardAvoidingView>
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { paddingBottom: 0 },
  fill: { flex: 1 },
  option: { justifyContent: 'center', borderBottomWidth: 1 },
});
