import React, { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Icon } from './controls';
import { palette, styles } from './styles';

export const sortLabels = {
  relevance: 'По умолчанию', newest: 'Сначала новые', price_asc: 'Сначала дешевле',
  price_desc: 'Сначала дороже', title: 'По названию',
};

function Sheet({ title, onClose, children }) {
  return (
    <Modal visible animationType="none" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={styles.screen} accessibilityViewIsModal>
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle} accessibilityRole="header">{title}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={`Закрыть: ${title}`} style={styles.toolButton}>
            <Icon name="close" />
          </Pressable>
        </View>
        {children}
      </SafeAreaView>
    </Modal>
  );
}

function parsePrice(value) {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return '';
  return /^\d+(?:\.\d{1,2})?$/.test(normalized) ? Number(normalized) : NaN;
}

export function FilterSheet({ filters, onApply, onClose }) {
  const [minimum, setMinimum] = useState(String(filters.minPrice));
  const [maximum, setMaximum] = useState(String(filters.maxPrice));
  const [inStock, setInStock] = useState(filters.inStock);
  const [error, setError] = useState('');
  const preset = maximum === '30' && !minimum;

  function apply() {
    const minPrice = parsePrice(minimum);
    const maxPrice = parsePrice(maximum);
    if (Number.isNaN(minPrice) || Number.isNaN(maxPrice) || (minPrice !== '' && maxPrice !== '' && minPrice > maxPrice)) {
      setError('Укажите цену от 0. Верхняя граница должна быть не ниже нижней.');
      return;
    }
    Keyboard.dismiss();
    onApply({ minPrice, maxPrice, inStock });
  }

  return (
    <Sheet title="Фильтры" onClose={onClose}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          <View style={styles.sheetBlock}>
            <Text style={styles.groupTitle}>Цена, BYN</Text>
            <View style={styles.fieldRow}>
              <View style={styles.fieldContainer}>
                <Text style={styles.fieldLabel}>От</Text>
                <TextInput testID="min-price" accessibilityLabel="Цена от" inputMode="decimal" maxLength={14}
                  placeholder="0" placeholderTextColor={palette.muted} value={minimum}
                  onChangeText={(value) => { setMinimum(value); setError(''); }}
                  style={[styles.priceInput, Boolean(error) && styles.invalid]} />
              </View>
              <View style={styles.fieldContainer}>
                <Text style={styles.fieldLabel}>До</Text>
                <TextInput testID="max-price" accessibilityLabel="Цена до" inputMode="decimal" maxLength={14}
                  placeholder="Без ограничения" placeholderTextColor={palette.muted} value={maximum}
                  onChangeText={(value) => { setMaximum(value); setError(''); }}
                  style={[styles.priceInput, Boolean(error) && styles.invalid]} />
              </View>
            </View>
            <Pressable testID="price-preset" accessibilityRole="button" accessibilityState={{ selected: preset }}
              onPress={() => { setMinimum(''); setMaximum('30'); setError(''); }}
              style={[styles.chip, { alignSelf: 'flex-start' }, preset && styles.chipSelected]}>
              <Text style={preset ? styles.chipTextSelected : styles.chipText}>До 30 BYN</Text>
            </Pressable>
            {error ? <Text style={styles.errorText} accessibilityRole="alert">{error}</Text> : null}
          </View>

          <View style={styles.sheetBlock}>
            <View style={styles.switchRow}>
              <Text style={styles.groupTitle}>Только в наличии</Text>
              <Switch accessibilityLabel="Только в наличии" value={inStock} onValueChange={setInStock}
                trackColor={{ true: palette.deep }} />
            </View>
          </View>
        </ScrollView>

        <View style={styles.sheetFooter}>
          <Button style={styles.flexButton} outline label="Сбросить" onPress={() => {
            setMinimum(''); setMaximum(''); setInStock(false); setError('');
          }} />
          <Button style={styles.flexButton} testID="apply-filters" label="Применить" onPress={apply} />
        </View>
      </KeyboardAvoidingView>
    </Sheet>
  );
}

export function SortSheet({ sort, onApply, onClose }) {
  return (
    <Sheet title="Сортировка" onClose={onClose}>
      <ScrollView contentContainerStyle={styles.sortList}>
        {Object.entries(sortLabels).map(([value, name]) => (
          <Pressable key={value} onPress={() => onApply(value)} accessibilityRole="button"
            accessibilityState={{ selected: value === sort }} style={styles.sortChoice}>
            <Text style={styles.chipText}>{name}</Text>
            {value === sort && <Icon name="check" />}
          </Pressable>
        ))}
      </ScrollView>
    </Sheet>
  );
}
