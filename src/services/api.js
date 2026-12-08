import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Localização fixa do restaurante (Santa Helena - PR)
export const RESTAURANT = { latitude: -24.8606, longitude: -54.3328, name: 'SaborExpress' };

// fetch com timeout e tratamento de erro padronizado
async function request(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error(`Erro ${res.status} ao consultar o serviço.`);
    return await res.json();
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Tempo esgotado. Verifique sua internet.');
    if (e.message?.includes('Network request failed')) throw new Error('Sem conexão com a internet.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// API externa 1: ViaCEP (endereço pelo CEP)
export async function fetchCep(cep) {
  const clean = cep.replace(/\D/g, '');
  if (clean.length !== 8) throw new Error('CEP deve ter 8 dígitos.');
  const data = await request(`https://viacep.com.br/ws/${clean}/json/`);
  if (data.erro) throw new Error('CEP não encontrado.');
  return data;
}

// API externa 2: OpenStreetMap Nominatim (coordenadas do endereço)
export async function geocodeAddress({ logradouro, localidade, uf }) {
  const q = encodeURIComponent(`${logradouro ? logradouro + ', ' : ''}${localidade}, ${uf}, Brasil`);
  const data = await request(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${q}`, {
    headers: { 'User-Agent': 'SaborExpress/1.0 (projeto academico UTFPR)' },
  });
  if (!data.length) throw new Error('Não foi possível localizar o endereço no mapa.');
  return { latitude: Number(data[0].lat), longitude: Number(data[0].lon) };
}

// Persistência local simples (AsyncStorage): último endereço usado
const ADDR_KEY = '@saborexpress:lastAddress';
export const saveLastAddress = (a) => AsyncStorage.setItem(ADDR_KEY, JSON.stringify(a));
export async function loadLastAddress() {
  const v = await AsyncStorage.getItem(ADDR_KEY);
  return v ? JSON.parse(v) : null;
}

// GPS do dispositivo
export async function getCurrentLocation() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Permissão de localização negada.');
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
}

// Distância em km (fórmula de Haversine)
export function distanceKm(a, b) {
  const R = 6371;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Taxa de entrega automática: R$ 5,00 + R$ 1,50 por km (máx. R$ 30,00)
export function deliveryFee(km) {
  return Math.min(5 + km * 1.5, 30);
}

// Gateway de pagamento SIMULADO (aprova após 2s; cartão terminado em 0000 é recusado)
export function processPayment({ method, card }) {
  return new Promise((resolve, reject) =>
    setTimeout(() => {
      if (method === 'cartao' && card?.endsWith('0000')) reject(new Error('Pagamento recusado pela operadora.'));
      else resolve({ transactionId: 'TX' + Date.now() });
    }, 2000)
  );
}
