import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { request } from './api';
import { Catalog } from './Catalog';
import { Button } from './controls';
import { Account, Book, Cart, Checkout, Order, Orders } from './ShopScreens';
import { problemMessage } from './shop-model';
import { palette, styles } from './styles';
import { shop } from './shop-styles';

const home = { name: 'catalog' };
const protectedScreens = ['cart', 'checkout', 'orders', 'order', 'account'];
const titles = {
  book: 'Карточка книги', cart: 'Корзина', checkout: 'Оформление заказа',
  orders: 'Мои заказы', order: 'Заказ', account: 'Аккаунт', login: 'Вход', register: 'Регистрация',
};
const labels = ['Каталог', 'Корзина', 'Заказы', 'Войти'];

export function Shop() {
  const [stack, setStack] = useState([home]);
  const [session, setSession] = useState(null);
  const [cart, setCart] = useState(null);
  const [revision, setRevision] = useState(0);
  const [retry, setRetry] = useState(0);
  const [resource, setResource] = useState(null);
  const [working, setWorking] = useState(false);
  const activeSession = useRef(null);
  const savedDestination = useRef(null);
  const actionInProgress = useRef(false);
  const screen = stack.at(-1);
  const secured = protectedScreens.includes(screen.name);
  const loading = resource?.screen !== screen || resource?.retry !== retry;
  const data = loading ? null : resource?.data;
  const loadError = loading ? null : resource?.error;

  function changeSession(value) {
    activeSession.current = value;
    setSession(value);
    setCart(null);
  }

  function requireLogin(destination, expired) {
    savedDestination.current = destination;
    setStack([home, { name: 'login', message: expired ? 'Сеанс завершён. Войдите снова.' : 'Войдите, чтобы продолжить.' }]);
  }

  function go(destination, mode = 'push') {
    Keyboard.dismiss();
    if (protectedScreens.includes(destination.name)) {
      const current = activeSession.current;
      if (!current || current.expiresAt <= Date.now()) {
        if (current) changeSession(null);
        requireLogin(destination, Boolean(current));
        return;
      }
    }
    setStack((previous) => {
      if (destination.name === 'catalog') return [home];
      if (mode === 'tab') return [home, destination];
      if (mode === 'replace') return [...previous.slice(0, -1), destination];
      return [...previous, destination];
    });
  }

  function back() {
    Keyboard.dismiss();
    if (stack.length <= 1 || actionInProgress.current) return false;
    setStack((previous) => previous.slice(0, -1));
    return true;
  }

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', back);
    return () => listener.remove();
  }, [stack.length]);

  async function authorized(path, options = {}) {
    const active = activeSession.current;
    if (!active || active.expiresAt <= Date.now()) {
      if (active) changeSession(null);
      requireLogin(screen, Boolean(active));
      throw new Error('Войдите, чтобы продолжить.');
    }
    try {
      const result = await request(path, { ...options, token: active.accessToken });
      if (activeSession.current !== active || options.signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
      return result;
    } catch (error) {
      if (error.status === 401 && activeSession.current === active && !options.signal?.aborted) {
        changeSession(null);
        requireLogin(screen, true);
      }
      throw error;
    }
  }

  useEffect(() => {
    if (screen.name === 'catalog' || screen.name === 'login' || screen.name === 'register') return;
    if (secured && !session) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const { name, id, page = 1 } = screen;
    const paths = {
      cart: '/me/cart', checkout: '/me/cart', orders: `/me/orders?page=${page}`,
      order: `/me/orders/${id}`, account: '/me',
    };
    const operation = name === 'book' ? request(`/books/${id}`, options) : authorized(paths[name], options);
    operation.then((value) => {
      if (controller.signal.aborted) return;
      if (name === 'cart' || name === 'checkout') setCart(value);
      setResource({ screen, retry, data: value });
    }).catch((error) => {
      if (!controller.signal.aborted && error.name !== 'AbortError') setResource({ screen, retry, error });
    });
    return () => controller.abort();
  }, [screen, session, retry]);

  async function act(run) {
    if (actionInProgress.current) return;
    actionInProgress.current = true;
    setWorking(true);
    try {
      return await run();
    } finally {
      actionInProgress.current = false;
      setWorking(false);
    }
  }

  async function signIn(mode, values) {
    const { account, accessToken, expiresIn } = await request(`/auth/${mode}`, { method: 'POST', body: values });
    const next = { account, accessToken, expiresAt: Date.now() + expiresIn * 1000 };
    changeSession(next);
    const destination = savedDestination.current || home;
    savedDestination.current = null;
    go(destination, 'tab');
    request('/me/cart', { token: accessToken }).then((value) => {
      if (activeSession.current === next) setCart((current) => current || value);
    }).catch(() => {});
  }

  async function addBook(book) {
    if (!activeSession.current) {
      requireLogin(screen, false);
      return false;
    }
    const current = await authorized('/me/cart');
    const quantity = (current.items.find((item) => item.book.id === book.id)?.quantity || 0) + 1;
    if (quantity > Math.min(book.stock, 99)) throw { code: 'insufficient_stock', unavailableItems: [{ title: book.title, available: book.stock }] };
    setCart(await authorized(`/me/cart/items/${book.id}`, { method: 'PUT', body: { quantity } }));
    return true;
  }

  async function changeItem(book, quantity) {
    const path = `/me/cart/items/${book.id}`;
    if (quantity === null) await authorized(path, { method: 'DELETE' });
    const value = quantity === null ? await authorized('/me/cart') :
      await authorized(path, { method: 'PUT', body: { quantity } });
    setCart(value);
    setResource({ screen, retry, data: value });
  }

  async function placeOrder(input) {
    const order = await authorized('/me/orders', { method: 'POST', body: input });
    setCart({ items: [], subtotal: 0, totalQuantity: 0 });
    setRevision((value) => value + 1);
    go({ name: 'order', id: order.id, confirmed: true }, 'tab');
  }

  function logout() {
    savedDestination.current = null;
    changeSession(null);
    go(home);
  }

  function screenContents() {
    if (screen.name === 'login' || screen.name === 'register') {
      return <Account key={screen.name} mode={screen.name} message={screen.message} working={working}
        onSubmit={(values) => act(() => signIn(screen.name, values))}
        onSwitch={() => go({ name: screen.name === 'login' ? 'register' : 'login' }, 'replace')} />;
    }
    if (loadError) return <View style={shop.panel}>
      <Text accessibilityRole="alert" style={styles.errorText}>{problemMessage(loadError, 'Не удалось загрузить данные.')}</Text>
      <Button label="Повторить запрос" onPress={() => setRetry((value) => value + 1)} />
    </View>;
    if (!data) return <View style={shop.panel} accessibilityState={{ busy: true }}>
      <ActivityIndicator color={palette.deep} /><Text style={shop.body}>Загружаем…</Text>
    </View>;

    switch (screen.name) {
      case 'book': return <Book book={data} working={working} onAdd={() => act(() => addBook(data))} go={go} />;
      case 'cart': return <Cart cart={data} working={working} onChange={(book, quantity) => act(() => changeItem(book, quantity))} go={go} />;
      case 'checkout': return <Checkout cart={data} name={session.account.displayName} working={working}
        onSubmit={(values) => act(() => placeOrder(values))} go={go} />;
      case 'orders': return <Orders orders={data} go={go} />;
      case 'order': return <Order order={data} confirmed={screen.confirmed} go={go} />;
      case 'account': return <View style={shop.panel}><Text style={shop.body}>{data.displayName}</Text>
        <Text style={shop.muted}>{data.email}</Text><Button label="Выйти" outline onPress={logout} /></View>;
      default: return null;
    }
  }

  const accountScreen = session ? 'account' : 'login';
  const tabs = [{ name: 'catalog' }, { name: 'cart' }, { name: 'orders' }, { name: accountScreen }];
  const activeTab = { checkout: 'cart', order: 'orders', register: 'login' }[screen.name] || screen.name;
  return (
    <KeyboardAvoidingView style={shop.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={screen.name === 'catalog' ? shop.flex : shop.hidden} accessibilityElementsHidden={screen.name !== 'catalog'}
        importantForAccessibility={screen.name === 'catalog' ? 'auto' : 'no-hide-descendants'}>
        <Catalog onBook={(id) => go({ name: 'book', id })} revision={revision} />
      </View>
      {screen.name !== 'catalog' && <>
        <View style={shop.topBar}>
          <Button label="Назад" outline disabled={working} onPress={back} testID="back-screen" />
          <Text style={shop.brand}>BookBox</Text>
        </View>
        <ScrollView key={screen.name} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={shop.content}>
          {screen.name !== 'book' && screen.name !== 'order' && <Text style={shop.title} accessibilityRole="header">{titles[screen.name]}</Text>}
          {screenContents()}
        </ScrollView>
      </>}
      <View accessibilityRole="tablist" style={shop.tabs}>
        {tabs.map((tab, index) => {
          const label = index === 1 && cart?.totalQuantity ? `Корзина (${cart.totalQuantity})` : index === 3 && session ? 'Аккаунт' : labels[index];
          return <Pressable key={tab.name} onPress={() => go(tab, 'tab')} disabled={working}
            accessibilityRole="tab" accessibilityState={{ selected: activeTab === tab.name, disabled: working }} testID={`tab-${tab.name}`}
            style={[shop.tab, activeTab === tab.name && shop.activeTab]}>
            <Text style={shop.tabLabel}>{label}</Text>
          </Pressable>;
        })}
      </View>
    </KeyboardAvoidingView>
  );
}
