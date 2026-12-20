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

test('the application icon is configured and present', async () => {
  const { expo } = JSON.parse(await read('app.json'));
  assert.equal(expo.icon, './assets/branding/icon.png');
  const content = await readFile(new URL(`../${expo.icon}`, import.meta.url));
  assert.ok(content.length > 100, 'icon should contain a rendered PNG');
  assert.equal(content.subarray(1, 4).toString('ascii'), 'PNG', 'icon should be a PNG');
  assert.equal(content.readUInt32BE(16), 1024, 'icon width should be 1024');
  assert.equal(content.readUInt32BE(20), 1024, 'icon height should be 1024');
});
