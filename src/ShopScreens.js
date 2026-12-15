import React, { useState } from 'react';
import { Image, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { Button } from './controls';
import { accountFields, deliveryFields, deliveryOptions, formatDate, formatMoney, giftFee,
  orderNumber, orderStatus, problemFields, problemMessage, validateFields } from './shop-model';
import { palette, styles } from './styles';
import { shop } from './shop-styles';

function ErrorMessage({ message }) {
  return message ? <Text style={styles.errorText} accessibilityRole="alert">{message}</Text> : null;
}

function Row({ children }) {
  return <View style={shop.row}>{children}</View>;
}

function fieldsForm(definitions, values, minPassword, save, setState, fallback) {
  return async () => {
    const data = Object.fromEntries(definitions.map(({ name }) => [name,
      name === 'password' ? values[name] || '' : (values[name] || '').trim()]));
    const errors = validateFields(definitions, data, minPassword);
    setState({ errors });
    if (Object.keys(errors).length) return;
    try {
      await save(data);
    } catch (error) {
      setState({ errors: problemFields(error), message: problemMessage(error, fallback) });
    }
  };
}

function Fields({ definitions, values, update, errors, mode, editable }) {
  return definitions.map(({ name, label, max, optional }) => {
    const password = name === 'password';
    const email = name === 'email';
    return <View key={name} style={shop.field}>
      <Text style={shop.label}>{label}{optional ? ' (необязательно)' : ''}</Text>
      <TextInput testID={`field-${name}`} accessibilityLabel={label}
        accessibilityHint={errors[name]} style={[shop.input, errors[name] && styles.invalid]} editable={editable}
        maxLength={max} value={values[name] || ''} onChangeText={(text) => update(name, text)}
        autoCapitalize={email || password ? 'none' : 'sentences'} autoCorrect={!email && !password}
        keyboardType={email ? 'email-address' : 'default'} secureTextEntry={password}
        autoComplete={email ? 'email' : password ? (mode === 'register' ? 'new-password' : 'current-password') : undefined}
        returnKeyType="done" />
      <ErrorMessage message={errors[name]} />
    </View>;
  });
}

export function Account({ mode, message, working, onSubmit, onSwitch }) {
  const [values, setValues] = useState({});
  const [form, setForm] = useState({ errors: {} });
  const register = mode === 'register';
  const definitions = register ? accountFields : accountFields.slice(1);
  const submit = fieldsForm(definitions, values, register ? 8 : 1, onSubmit, setForm,
    register ? 'Не удалось зарегистрироваться. Повторите попытку.' : 'Не удалось войти. Проверьте почту и пароль.');

  return <View style={shop.panel}>
    {message ? <Text style={shop.muted}>{message}</Text> : null}
    <Fields definitions={definitions} values={values} update={(key, value) => setValues((draft) => ({ ...draft, [key]: value }))}
      errors={form.errors} mode={mode} editable={!working} />
    <ErrorMessage message={form.message} />
    <Button label={register ? 'Создать аккаунт' : 'Войти'} onPress={submit} disabled={working} testID="submit-auth" />
    <Button label={register ? 'Уже есть аккаунт' : 'Создать аккаунт'} onPress={onSwitch} disabled={working} outline testID="switch-auth" />
  </View>;
}

export function Book({ book, working, onAdd, go }) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [coverFailed, setCoverFailed] = useState(false);

  async function add() {
    setError('');
    setMessage('');
    try {
      if (await onAdd()) setMessage('Книга добавлена в корзину.');
    } catch (failure) {
      setError(problemMessage(failure, 'Не удалось добавить книгу. Проверьте корзину и повторите.'));
    }
  }

  return <>
    <Text style={shop.title} accessibilityRole="header">{book.title}</Text>
    <View style={shop.cover}>
      <Text style={shop.coverText}>{book.title}</Text>
      {book.coverUrl && !coverFailed ? <Image source={{ uri: book.coverUrl }} style={shop.coverImage} resizeMode="cover"
        accessibilityLabel={`Обложка книги «${book.title}»`} accessible onError={() => setCoverFailed(true)} /> : null}
    </View>
    <View style={shop.panel}>
      <Text style={shop.muted}>{book.authors.map(({ name }) => name).join(', ')}</Text>
      <Text style={shop.total}>{formatMoney(book.price)}</Text>
      <Text style={shop.body}>{book.stock ? 'В наличии' : 'Нет в наличии'}</Text>
      {book.description ? <Text style={shop.body}>{book.description}</Text> : null}
      <Text style={shop.muted}>{[book.publisher.name, book.publicationYear, book.isbn].filter(Boolean).join(' · ')}</Text>
      <Button label="В корзину" disabled={working || book.stock < 1} onPress={add} testID="add-book" />
      {message ? <Text style={shop.success} accessibilityRole="alert" accessibilityLiveRegion="polite">{message}</Text> : null}
      <ErrorMessage message={error} />
      <Button label="Перейти в корзину" outline disabled={working} onPress={() => go({ name: 'cart' })} testID="open-cart" />
    </View>
  </>;
}

export function Cart({ cart, onChange, go, working }) {
  const [error, setError] = useState('');
  async function update(book, quantity) {
    setError('');
    try {
      await onChange(book, quantity);
    } catch (failure) {
      setError(problemMessage(failure, 'Не удалось изменить корзину. Обновите её и повторите.'));
    }
  }

  if (!cart.items.length) return <View style={shop.panel}>
    <Text style={shop.body}>Корзина пуста.</Text><Button label="Продолжить покупки" onPress={() => go({ name: 'catalog' })} />
  </View>;

  return <View style={shop.panel}>
    {cart.items.map(({ book, quantity, lineTotal }) => <View key={book.id} style={shop.line}>
      <Pressable onPress={() => go({ name: 'book', id: book.id })} accessibilityRole="link" disabled={working} style={shop.orderLink}>
        <Text style={shop.label}>{book.title}</Text><Text style={shop.body}>{formatMoney(lineTotal)}</Text>
      </Pressable>
      <Row>
        <Button label="−" outline disabled={working || quantity <= 1} onPress={() => update(book, quantity - 1)} testID={`minus-${book.id}`}
          accessibilityLabel={`Уменьшить количество «${book.title}»`} />
        <Text style={shop.body} accessibilityLabel={`Количество: ${quantity}`}>{quantity}</Text>
        <Button label="+" outline disabled={working || quantity >= Math.min(book.stock, 99)} onPress={() => update(book, quantity + 1)}
          testID={`plus-${book.id}`} accessibilityLabel={`Увеличить количество «${book.title}»`} />
        <Button label="Удалить" outline disabled={working} onPress={() => update(book, null)} testID={`remove-${book.id}`}
          accessibilityLabel={`Удалить «${book.title}»`} />
      </Row>
    </View>)}
    <Text style={shop.total} accessibilityLiveRegion="polite">Итого: {formatMoney(cart.subtotal)}</Text>
    <ErrorMessage message={error} />
    <Button label="Оформить заказ" disabled={working} onPress={() => go({ name: 'checkout' })} testID="open-checkout" />
    <Button label="Продолжить покупки" outline disabled={working} onPress={() => go({ name: 'catalog' })} />
  </View>;
}

export function Checkout({ cart, name, onSubmit, working, go }) {
  const [method, setMethod] = useState('courier');
  const [giftWrap, setGiftWrap] = useState(false);
  const [values, setValues] = useState({ recipientName: name });
  const [form, setForm] = useState({ errors: {} });
  const fee = deliveryOptions.find(({ value }) => value === method).fee;
  const packaging = giftWrap ? giftFee : 0;
  const submit = fieldsForm(deliveryFields, values, 1, (data) => onSubmit({
    delivery: { ...data, apartment: data.apartment || null, method }, giftWrap,
  }), setForm, 'Не удалось подтвердить заказ. Проверьте историю перед повторной отправкой.');

  if (!cart.items.length) return <View style={shop.panel}>
    <Text style={shop.body}>Корзина пуста.</Text><Button label="К каталогу" onPress={() => go({ name: 'catalog' })} />
  </View>;

  return <View style={shop.panel}>
    <Text style={shop.label} accessibilityRole="header">Способ доставки</Text>
    <Row>{deliveryOptions.map(({ value, label }) => <Pressable key={value} onPress={() => setMethod(value)}
      accessibilityRole="radio" accessibilityState={{ checked: method === value, disabled: working }} disabled={working}
      style={[shop.option, method === value && shop.activeTab]}>
      <Text style={shop.label}>{label}</Text>
    </Pressable>)}</Row>
    <Fields definitions={deliveryFields} values={values} update={(key, value) => setValues((draft) => ({ ...draft, [key]: value }))}
      errors={form.errors} editable={!working} />
    <View style={shop.switchRow}>
      <Text style={shop.label}>Подарочная упаковка</Text>
      <Switch testID="gift-wrap" accessibilityLabel="Подарочная упаковка" value={giftWrap} disabled={working}
        onValueChange={setGiftWrap} trackColor={{ true: palette.deep }} />
    </View>
    <Text style={shop.body}>Книги: {formatMoney(cart.subtotal)}</Text>
    <Text style={shop.body}>Доставка: {formatMoney(fee)}</Text>
    <Text style={shop.body}>Упаковка: {formatMoney(packaging)}</Text>
    <Text style={shop.total} testID="checkout-total" accessibilityLiveRegion="polite">Итого: {formatMoney(cart.subtotal + fee + packaging)}</Text>
    <ErrorMessage message={form.message} />
    <Button label="Оформить заказ" onPress={submit} disabled={working} testID="submit-order" />
    <Button label="К корзине" outline disabled={working} onPress={() => go({ name: 'cart' })} />
  </View>;
}

export function Orders({ orders, go }) {
  const { items, total, page, pageSize } = orders;
  const pages = Math.ceil(total / pageSize);
  return <View style={shop.panel}>
    {total === 0 && <Text style={shop.body}>У вас пока нет заказов.</Text>}
    {items.map((order) => <Pressable key={order.id} accessibilityRole="link" testID={`order-${order.id}`}
      onPress={() => go({ name: 'order', id: order.id })} style={shop.orderLink}>
      <Text style={shop.label}>Заказ № {orderNumber(order)}</Text>
      <Text style={shop.muted}>{formatDate(order.createdAt)} · {orderStatus(order.status)}</Text>
      <Text style={shop.total}>{formatMoney(order.total)}</Text>
    </Pressable>)}
    {pages > 1 && <Row>
      <Button label="Назад" outline disabled={page <= 1} onPress={() => go({ name: 'orders', page: page - 1 }, 'replace')} />
      <Text style={shop.body}>{page} из {pages}</Text>
      <Button label="Дальше" outline disabled={page >= pages} onPress={() => go({ name: 'orders', page: page + 1 }, 'replace')} />
    </Row>}
  </View>;
}

export function Order({ order, confirmed, go }) {
  const title = `Заказ № ${orderNumber(order)}`;
  const { delivery } = order;
  return <>
    <Text style={shop.title} accessibilityRole="header">{confirmed ? 'Заказ оформлен' : title}</Text>
    <View style={shop.panel}>
      {confirmed ? <Text style={shop.label}>{title}</Text> : null}
      <Text style={shop.success}>{orderStatus(order.status)}</Text>
      <Text style={shop.body}>{formatDate(order.createdAt)} · {deliveryOptions.find(({ value }) => value === delivery.method)?.label || delivery.method}</Text>
      <Text style={shop.muted}>{[delivery.recipientName, delivery.city, delivery.street, delivery.house, delivery.apartment].filter(Boolean).join(', ')}</Text>
      {order.items.map((item) => <View key={item.bookId} style={shop.line}>
        <Text style={shop.body}>{item.title} × {item.quantity}</Text>
        <Text style={shop.body}>{formatMoney(item.lineTotal)}</Text>
      </View>)}
      <Text style={shop.total}>Итого: {formatMoney(order.total)}</Text>
      <Button label="К моим заказам" onPress={() => go({ name: 'orders' }, 'tab')} testID="order-history" />
      <Button label="К каталогу" outline onPress={() => go({ name: 'catalog' })} />
    </View>
  </>;
}
