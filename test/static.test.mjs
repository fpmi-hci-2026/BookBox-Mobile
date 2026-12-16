import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('the Expo application is configured for Android and iOS', async () => {
  const { expo } = JSON.parse(await read('app.json'));
  assert.equal(expo.name, 'BookBox');
  assert.equal(expo.slug, 'bookbox-mobile');
  assert.deepEqual(expo.platforms, ['android', 'ios']);
});

test('the entry point registers the shop screen', async () => {
  const index = await read('index.js');
  assert.match(index, /registerRootComponent/);
  assert.match(index, /\.\/src\/(Catalog|Shop)/);
});

test('the API module selects a host for the emulator', async () => {
  const api = await read('src/api.js');
  assert.match(api, /10\.0\.2\.2/);
  assert.match(api, /EXPO_PUBLIC_API_URL/);
});
