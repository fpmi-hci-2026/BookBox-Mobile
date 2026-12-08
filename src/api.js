import { Platform } from 'react-native';

const localHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') || `http://${localHost}:3000/v1`;

async function get(path, signal) {
  const response = await fetch(`${apiUrl}${path}`, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Catalog API: HTTP ${response.status}`);
  return response.json();
}

export function getBooks(filters, signal) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value !== false) query.set(key, String(value));
  }
  return get(`/books?${query}`, signal);
}

export function getGenres(signal) {
  return get('/genres', signal);
}
