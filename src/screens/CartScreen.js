import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { findCoupon, createOrder } from '../database/db';
import { fetchCep, geocodeAddress, getCurrentLocation, distanceKm, deliveryFee, processPayment, RESTAURANT, saveLastAddress, loadLastAddress } from '../services/api';
import { Button, Card, Empty, Input, s } from '../components/UI';
import { colors, money } from '../theme';

export default function CartScreen({ navigation }) {
  const { items, changeQty, subtotal, clear } = useCart();
  const { user } = useAuth();
  const [cep, setCep] = useState('');
  const [addr, setAddr] = useState(null);
  const [number, setNumber] = useState('');
  const [coords, setCoords] = useState(null);
  const [fee, setFee] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [payment, setPayment] = useState('pix');
  const [card, setCard] = useState('');
  const [loading, setLoading] = useState('');
  const [errors, setErrors] = useState({});

  // Recupera o último endereço salvo no AsyncStorage
  useEffect(() => {
    loadLastAddress().then((a) => {
      if (!a) return;
      setCep(a.cep); setAddr(a.addr); setNumber(a.number);
      if (a.coords) applyCoords(a.coords);
    }).catch(() => {});
  }, []);

  function applyCoords(c) {
    const km = distanceKm(RESTAURANT, c);
    setCoords({ latitude: c.latitude, longitude: c.longitude, km });
    setFee(deliveryFee(km));
  }

  const discount = coupon ? (subtotal * coupon.percent) / 100 : 0;
  const total = subtotal - discount + (fee || 0);

  async function searchCep() {
    setLoading('cep'); setErrors({});
    try {
      const a = await fetchCep(cep);          // API 1: ViaCEP
      setAddr(a);
      try { applyCoords(await geocodeAddress(a)); } // API 2: Nominatim → taxa automática
      catch (e) { setErrors({ gps: e.message + ' Use o GPS.' }); setFee(null); setCoords(null); }
    } catch (e) { setErrors({ cep: e.message }); setAddr(null); }
    finally { setLoading(''); }
  }

  async function useGps() {
    setLoading('gps');
    try {
      applyCoords(await getCurrentLocation());
    } catch (e) {
      Alert.alert('Localização', e.message + ' Será cobrada a taxa padrão de R$ 10,00.');
      setCoords(null);
      setFee(10);
    } finally { setLoading(''); }
  }

  async function applyCoupon() {
    if (!couponCode.trim()) return setErrors({ coupon: 'Digite um cupom.' });
    try {
      const c = await findCoupon(couponCode);
      if (!c) return setErrors({ coupon: 'Cupom inválido ou inativo.' });
      setErrors({}); setCoupon(c);
    } catch { setErrors({ coupon: 'Erro ao validar cupom.' }); }
  }

  async function checkout() {
    const e = {};
    if (!addr) e.cep = 'Busque um CEP válido.';
    if (!number.trim()) e.number = 'Informe o número.';
    if (fee === null) e.gps = 'Calcule a taxa de entrega.';
    if (payment === 'cartao' && card.replace(/\D/g, '').length !== 16) e.card = 'Cartão deve ter 16 dígitos.';
    setErrors(e);
    if (Object.keys(e).length) return Alert.alert('Atenção', 'Corrija os campos destacados.');

    setLoading('pay');
    try {
      await processPayment({ method: payment, card: card.replace(/\D/g, '') });
      const id = await createOrder({
        user_id: user.id, items, subtotal, fee, discount, total, payment,
        address: `${addr.logradouro}, ${number} - ${addr.bairro}, ${addr.localidade}/${addr.uf}`,
        lat: coords?.latitude ?? RESTAURANT.latitude + 0.01, lng: coords?.longitude ?? RESTAURANT.longitude + 0.01,
      });
      await saveLastAddress({ cep, addr, number, coords });
      clear(); setCoupon(null); setCouponCode('');
      Alert.alert('Pedido confirmado! 🎉', `Pedido #${id} enviado para a cozinha.`);
      navigation.navigate('Pedidos');
    } catch (err) {
      Alert.alert('Pagamento', err.message);
    } finally { setLoading(''); }
  }

  if (!items.length) return <View style={s.screen}><Empty icon="cart-outline" text="Seu carrinho está vazio" /></View>;

  const Footer = (
    <View>
      <Card>
        <Text style={[s.title, { marginBottom: 12 }]}>📍 Endereço de entrega</Text>
        <View style={s.row}>
          <Input style={{ flex: 1, marginRight: 8 }} placeholder="CEP" value={cep} onChangeText={setCep} keyboardType="numeric" maxLength={9} error={errors.cep} />
          <Button title="Buscar" onPress={searchCep} loading={loading === 'cep'} style={{ paddingHorizontal: 16, marginBottom: 12 }} />
        </View>
        {addr && <Text style={{ color: colors.text, marginBottom: 8 }}>{addr.logradouro} - {addr.bairro}, {addr.localidade}/{addr.uf}</Text>}
        <Input placeholder="Número / complemento" value={number} onChangeText={setNumber} error={errors.number} />
        <Button title={coords ? `${coords.km.toFixed(1)} km do restaurante • usar GPS` : 'Usar minha localização (GPS)'} icon="navigate-outline" variant="outline" onPress={useGps} loading={loading === 'gps'} />
        {errors.gps && <Text style={s.error}>{errors.gps}</Text>}
      </Card>

      <Card>
        <Text style={[s.title, { marginBottom: 12 }]}>🏷️ Cupom</Text>
        <View style={s.row}>
          <Input style={{ flex: 1, marginRight: 8 }} placeholder="Ex.: BEMVINDO10" value={couponCode} onChangeText={setCouponCode} autoCapitalize="characters" error={errors.coupon} />
          <Button title="Aplicar" onPress={applyCoupon} style={{ paddingHorizontal: 16, marginBottom: 12 }} />
        </View>
        {coupon && <Text style={{ color: colors.success, fontWeight: '700' }}>Cupom {coupon.code} aplicado (-{coupon.percent}%)</Text>}
      </Card>

      <Card>
        <Text style={[s.title, { marginBottom: 12 }]}>💳 Pagamento</Text>
        <View style={[s.row, { gap: 8, marginBottom: 12 }]}>
          {[['pix', 'PIX', 'qr-code-outline'], ['cartao', 'Cartão', 'card-outline'], ['dinheiro', 'Dinheiro', 'cash-outline']].map(([k, l, ic]) => (
            <Pressable key={k} onPress={() => setPayment(k)}
              style={{ flex: 1, alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1.5, borderColor: payment === k ? colors.primary : colors.border, backgroundColor: payment === k ? '#FFF1F2' : '#fff' }}>
              <Ionicons name={ic} size={22} color={payment === k ? colors.primary : colors.muted} />
              <Text style={{ fontWeight: '600', color: colors.text }}>{l}</Text>
            </Pressable>
          ))}
        </View>
        {payment === 'cartao' && <Input placeholder="Número do cartão (16 dígitos)" value={card} onChangeText={setCard} keyboardType="numeric" maxLength={19} error={errors.card} />}
        <Text style={[s.muted, { fontSize: 12 }]}>Gateway de pagamento simulado (sandbox).</Text>
      </Card>

      <Card>
        <Row l="Subtotal" v={money(subtotal)} />
        {discount > 0 && <Row l="Desconto" v={'- ' + money(discount)} color={colors.success} />}
        <Row l="Taxa de entrega" v={fee === null ? '—' : money(fee)} />
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
        <Row l="Total" v={money(total)} bold />
      </Card>
      <Button title={`Finalizar pedido • ${money(total)}`} onPress={checkout} loading={loading === 'pay'} style={{ marginBottom: 24 }} />
    </View>
  );

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={{ padding: 16 }}
      data={items}
      keyExtractor={(i) => i.key}
      keyboardShouldPersistTaps="handled"
      ListFooterComponent={Footer}
      renderItem={({ item }) => (
        <Card style={[s.row, { padding: 12 }]}>
          <Text style={{ fontSize: 32 }}>{item.emoji}</Text>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ fontWeight: '700', color: colors.dark }}>{item.name}</Text>
            {!!item.note && <Text style={[s.muted, { fontSize: 12 }]}>Obs: {item.note}</Text>}
            <Text style={{ color: colors.primary, fontWeight: '700' }}>{money(item.price * item.qty)}</Text>
          </View>
          <Pressable onPress={() => changeQty(item.key, -1)}><Ionicons name="remove-circle-outline" size={28} color={colors.primary} /></Pressable>
          <Text style={{ marginHorizontal: 10, fontWeight: '700' }}>{item.qty}</Text>
          <Pressable onPress={() => changeQty(item.key, 1)}><Ionicons name="add-circle" size={28} color={colors.primary} /></Pressable>
        </Card>
      )}
    />
  );
}

const Row = ({ l, v, bold, color }) => (
  <View style={[s.row, { justifyContent: 'space-between', marginVertical: 3 }]}>
    <Text style={{ color: colors.text, fontWeight: bold ? '800' : '400', fontSize: bold ? 18 : 15 }}>{l}</Text>
    <Text style={{ color: color || colors.dark, fontWeight: bold ? '800' : '600', fontSize: bold ? 18 : 15 }}>{v}</Text>
  </View>
);
