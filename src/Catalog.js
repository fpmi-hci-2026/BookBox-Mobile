import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getBooks, getGenres } from './api';
import { FilterSheet, SortSheet, sortLabels } from './CatalogSheets';
import { Button, Icon } from './controls';
import { palette, styles } from './styles';

const pageSize = 8;
const initialParams = { q: '', minPrice: '', maxPrice: '', genreId: '', inStock: false, sort: 'relevance', page: 1 };
const price = new Intl.NumberFormat('ru-BY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const filterPrice = new Intl.NumberFormat('ru-BY', { maximumFractionDigits: 2 });
const covers = [
  ['#EEF3FB', '#CFDAEE', '#243A6B'], ['#E9F0EF', '#CFDEDB', '#24494D'],
  ['#F6E9DA', '#E5CFB2', '#6B4416'], ['#FBEAEA', '#EFD0D0', '#6B2C2C'],
  ['#ECE9F5', '#D4CDE4', '#4A3563'], ['#EEF7F0', '#CFE6D7', '#274F37'],
];

function bookCount(total) {
  const last = total % 10;
  const lastTwo = total % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return `${total} книг`;
  if (last === 1) return `${total} книга`;
  if (last >= 2 && last <= 4) return `${total} книги`;
  return `${total} книг`;
}

function BookCard({ book, width, onOpen }) {
  const [failedImage, setFailedImage] = useState(null);
  const [top, bottom, ink] = covers[(Number.parseInt(book.id.slice(-2), 16) || 0) % covers.length];

  return (
    <Pressable testID={`book-${book.id}`} style={[styles.card, { width }]} onPress={() => onOpen(book.id)}
      accessibilityRole="button" accessibilityLabel={`${book.title}, ${price.format(book.price)} BYN, ${book.stock ? 'в наличии' : 'нет в наличии'}`}>
      <LinearGradient colors={[top, bottom]} start={{ x: 0, y: 0 }} end={{ x: .6, y: 1 }} style={styles.cover}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[styles.coverFrame, { borderColor: ink }]} />
        <Text style={[styles.coverTitle, { color: ink }]} numberOfLines={4}>{book.title}</Text>
        {book.coverUrl && book.coverUrl !== failedImage ? (
          <Image style={styles.coverImage} source={{ uri: book.coverUrl }} resizeMode="cover"
            onError={() => setFailedImage(book.coverUrl)} />
        ) : null}
      </LinearGradient>
      <Text style={styles.bookTitle} accessibilityRole="header">{book.title}</Text>
      <Text style={styles.bookAuthor}>{book.authors.map(({ name }) => name).join(', ')}</Text>
      <Text style={styles.price}>{price.format(book.price)} <Text style={styles.currency}>BYN</Text></Text>
      <Text style={[styles.availability, book.stock <= 0 && styles.availabilityOut]}>
        {book.stock > 0 ? 'В наличии' : 'Нет в наличии'}
      </Text>
    </Pressable>
  );
}

function Feedback({ status, onRetry }) {
  const messages = {
    loading: ['Загружаем каталог…'],
    empty: ['Книги не найдены', 'Измените запрос или сбросьте фильтры.'],
    error: ['Не удалось загрузить каталог', 'Проверьте соединение и повторите запрос.'],
  };
  const [title, detail] = messages[status];

  return (
    <View style={styles.notice}>
      {status === 'loading' && <ActivityIndicator color={palette.deep} />}
      <Text style={styles.noticeTitle} testID={`catalog-${status}`} accessibilityRole={status === 'error' ? 'alert' : 'header'}>{title}</Text>
      {detail && <Text style={styles.noticeDetail}>{detail}</Text>}
      {status === 'error' && <Button testID="retry-catalog" label="Повторить запрос" onPress={onRetry} />}
    </View>
  );
}

function AppliedFilters({ params, onChange }) {
  const labels = [];
  if (params.q) labels.push([`Поиск: ${params.q}`, { q: '' }, 'search']);
  if (params.minPrice !== '' || params.maxPrice !== '') {
    const from = params.minPrice === '' ? '' : ` от ${filterPrice.format(params.minPrice)}`;
    const to = params.maxPrice === '' ? '' : ` до ${filterPrice.format(params.maxPrice)}`;
    labels.push([`Цена${from}${to} BYN`, { minPrice: '', maxPrice: '' }, 'price']);
  }
  if (params.inStock) labels.push(['В наличии', { inStock: false }, 'stock']);
  if (!labels.length) return null;

  return (
    <View style={styles.appliedFilters}>
      {labels.map(([label, change, key]) => (
        <Pressable key={key} testID={`active-${key}`} onPress={() => onChange(change)}
          accessibilityRole="button" accessibilityLabel={`Снять фильтр «${label}»`} style={styles.appliedChip}>
          <Text style={styles.appliedText}>{label}</Text><Icon name="close" size={14} />
        </Pressable>
      ))}
    </View>
  );
}

export function Catalog({ onBook, revision }) {
  const { width } = useWindowDimensions();
  const columns = width >= 1024 ? 4 : width >= 768 ? 3 : 2;
  const gutter = width >= 1024 ? 44 : width >= 768 ? 32 : width >= 430 ? 20 : 16;
  const gap = width >= 768 ? 20 : width >= 430 ? 16 : 12;
  const cardWidth = Math.floor((width - 2 * gutter - gap * (columns - 1)) / columns);
  const scroll = useRef(null);
  const [params, setParams] = useState(initialParams);
  const [search, setSearch] = useState('');
  const [genres, setGenres] = useState([]);
  const [catalog, setCatalog] = useState({ status: 'loading', items: [], total: 0 });
  const [sheet, setSheet] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    getGenres(request.signal).then(({ items }) => {
      if (!request.signal.aborted && Array.isArray(items)) setGenres(items);
    }).catch(() => {
      if (!request.signal.aborted) setGenres([]);
    });
    return () => request.abort();
  }, [retry]);

  useEffect(() => {
    const request = new AbortController();
    setCatalog({ status: 'loading', items: [], total: 0 });
    getBooks({ ...params, pageSize }, request.signal).then(({ items, total }) => {
      if (request.signal.aborted) return;
      if (!Array.isArray(items) || !Number.isInteger(total)) throw new Error('Invalid catalog response');
      const lastPage = Math.max(1, Math.ceil(total / pageSize));
      if (total && params.page > lastPage) {
        setParams({ ...params, page: lastPage });
        return;
      }
      setCatalog({ status: items.length ? 'ready' : 'empty', items, total });
    }).catch(() => {
      if (!request.signal.aborted) setCatalog({ status: 'error', items: [], total: 0 });
    });
    return () => request.abort();
  }, [params, retry, revision]);

  function changeParams(change, page = 1) {
    if (Object.hasOwn(change, 'q')) setSearch(change.q);
    setParams((previous) => ({ ...previous, ...change, page }));
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function submitSearch() {
    Keyboard.dismiss();
    changeParams({ q: search.trim() });
  }

  const showCount = catalog.status === 'ready' || catalog.status === 'empty';
  const filterCount = Number(params.minPrice !== '' || params.maxPrice !== '') + Number(params.inStock);
  const lastPage = Math.max(1, Math.ceil(catalog.total / pageSize));

  return (
    <>
      <View style={[styles.header, { paddingHorizontal: gutter }]}>
        <Text style={styles.brand} accessibilityRole="header">Book<Text style={styles.brandAccent}>Box</Text></Text>
        <Text style={styles.headerLabel}>Каталог</Text>
      </View>

      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}>
        <View style={styles.search}>
          <TextInput testID="search-input" accessibilityLabel="Название, автор или ISBN"
            placeholder="Название, автор или ISBN" placeholderTextColor={palette.muted}
            value={search} onChangeText={setSearch} onSubmitEditing={submitSearch} returnKeyType="search"
            autoCorrect={false} autoCapitalize="none" maxLength={200} style={styles.searchInput} />
          <Pressable testID="search-submit" onPress={submitSearch} accessibilityRole="button" accessibilityLabel="Найти книги" style={styles.searchButton}>
            <Icon name="search" />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}
          keyboardShouldPersistTaps="handled" accessibilityLabel="Жанры">
          {[{ id: '', name: 'Все книги' }, ...genres].map((genre) => {
            const selected = params.genreId === genre.id;
            return (
              <Pressable key={genre.id} accessibilityRole="button" accessibilityState={{ selected }}
                onPress={() => changeParams({ genreId: genre.id })} style={[styles.chip, selected && styles.chipSelected]}>
                <Text style={selected ? styles.chipTextSelected : styles.chipText}>{genre.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.toolbar}>
          <Text style={styles.count} testID="book-count" accessibilityLiveRegion="polite">
            {showCount ? bookCount(catalog.total) : ''}
          </Text>
          <Pressable testID="open-filters" accessibilityRole="button" onPress={() => setSheet('filters')} style={styles.toolButton}>
            <Icon name="filters" size={18} />
            <Text style={styles.toolText}>{filterCount ? `Фильтры · ${filterCount}` : 'Фильтры'}</Text>
          </Pressable>
          <Pressable testID="open-sort" accessibilityRole="button" accessibilityLabel={`Сортировка: ${sortLabels[params.sort]}`}
            onPress={() => setSheet('sort')} style={styles.toolButton}>
            <Icon name="sort" size={18} />
          </Pressable>
        </View>

        <AppliedFilters params={params} onChange={changeParams} />

        {catalog.status === 'ready' ? (
          <View style={[styles.grid, { columnGap: gap }]}>
            {catalog.items.map((book) => <BookCard key={book.id} book={book} width={cardWidth} onOpen={onBook} />)}
          </View>
        ) : <Feedback status={catalog.status} onRetry={() => setRetry((attempt) => attempt + 1)} />}

        {catalog.status === 'ready' && lastPage > 1 && (
          <View style={styles.pager}>
            <Button outline label="Назад" disabled={params.page <= 1} onPress={() => changeParams({}, params.page - 1)} />
            <Text style={styles.pagerText}>{params.page} из {lastPage}</Text>
            <Button outline label="Дальше" disabled={params.page >= lastPage} onPress={() => changeParams({}, params.page + 1)} />
          </View>
        )}
      </ScrollView>

      {sheet === 'filters' && <FilterSheet filters={params} onClose={() => setSheet(null)} onApply={(filters) => {
        setSheet(null);
        changeParams(filters);
      }} />}
      {sheet === 'sort' && <SortSheet sort={params.sort} onClose={() => setSheet(null)} onApply={(sort) => {
        setSheet(null);
        changeParams({ sort });
      }} />}
    </>
  );
}
