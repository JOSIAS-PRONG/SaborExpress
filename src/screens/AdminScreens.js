import { useCallback, useState } from 'react';
import { Alert, FlatList, Image, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import CameraCapture from '../components/CameraCapture';
import { getProducts, saveProduct, toggleProduct, getCoupons, addCoupon, toggleCoupon, getAllOrders } from '../database/db';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Empty, Input, Stars, s } from '../components/UI';
import { ProductThumb } from './MenuScreen';
import { colors, money } from '../theme';

// ---------- Produtos e promoções ----------
export function AdminProductsScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const load = async () => {
    try { setProducts(await getProducts(false)); } catch { Alert.alert('Erro', 'Falha ao carregar produtos.'); }
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  return (
    <View style={s.screen}>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 90 }} data={products} keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) => (
          <Pressable onPress={() => navigation.navigate('ProductForm', { product: item })}>
            <Card style={[s.row, { padding: 12, opacity: item.active ? 1 : 0.5 }]}>
              <ProductThumb item={item} size={52} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '700', color: colors.dark }}>{item.name}</Text>
                <Text style={s.muted}>{item.category} • {money(item.price)}</Text>
                {item.promo_price && <Text style={{ color: colors.success, fontWeight: '700' }}>Promoção: {money(item.promo_price)}</Text>}
              </View>
              <Switch value={!!item.active} onValueChange={async (v) => { await toggleProduct(item.id, v); load(); }} trackColor={{ true: colors.primary }} />
            </Card>
          </Pressable>
        )}
      />
      <Button title="Novo produto" icon="add" onPress={() => navigation.navigate('ProductForm', {})} style={{ position: 'absolute', bottom: 16, left: 16, right: 16 }} />
    </View>
  );
}

export function ProductFormScreen({ route, navigation }) {
  const p = route.params?.product || {};
  const [f, setF] = useState({
    id: p.id, name: p.name || '', description: p.description || '', category: p.category || '', emoji: p.emoji || '🍽️',
    price: p.price ? String(p.price) : '', promo_price: p.promo_price ? String(p.promo_price) : '', image: p.image || null,
  });
  const [errors, setErrors] = useState({});
  const [camera, setCamera] = useState(false);
  const set = (k) => (v) => setF((prev) => ({ ...prev, [k]: v }));
  const num = (v) => parseFloat(String(v).replace(',', '.'));

  async function save() {
    const e = {};
    if (f.name.trim().length < 3) e.name = 'Nome obrigatório.';
    if (!f.category.trim()) e.category = 'Categoria obrigatória.';
    if (!(num(f.price) > 0)) e.price = 'Preço inválido.';
    if (f.promo_price && !(num(f.promo_price) > 0 && num(f.promo_price) < num(f.price))) e.promo = 'Promoção deve ser menor que o preço.';
    setErrors(e);
    if (Object.keys(e).length) return;
    try {
      await saveProduct({ ...f, price: num(f.price), promo_price: f.promo_price ? num(f.promo_price) : null });
      navigation.goBack();
    } catch { Alert.alert('Erro', 'Não foi possível salvar.'); }
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <Pressable onPress={() => setCamera(true)} style={{ alignItems: 'center', marginBottom: 16 }}>
        <ProductThumb item={f} size={120} />
        <Text style={{ color: colors.primary, marginTop: 8, fontWeight: '600' }}>📷 Tirar foto do produto</Text>
      </Pressable>
      <Input label="Nome" value={f.name} onChangeText={set('name')} error={errors.name} />
      <Input label="Descrição" value={f.description} onChangeText={set('description')} />
      <View style={s.row}>
        <Input label="Categoria" value={f.category} onChangeText={set('category')} error={errors.category} style={{ flex: 1, marginRight: 8 }} />
        <Input label="Emoji" value={f.emoji} onChangeText={set('emoji')} style={{ width: 80 }} />
      </View>
      <View style={s.row}>
        <Input label="Preço (R$)" value={f.price} onChangeText={set('price')} keyboardType="decimal-pad" error={errors.price} style={{ flex: 1, marginRight: 8 }} />
        <Input label="Promoção (R$)" value={f.promo_price} onChangeText={set('promo_price')} keyboardType="decimal-pad" error={errors.promo} style={{ flex: 1 }} placeholder="Opcional" />
      </View>
      <Button title="Salvar" icon="save-outline" onPress={save} />
      <CameraCapture visible={camera} title="Foto do produto" onClose={() => setCamera(false)} onCapture={set('image')} />
    </ScrollView>
  );
}

// ---------- Cupons ----------
export function AdminCouponsScreen() {
  const [coupons, setCoupons] = useState([]);
  const [code, setCode] = useState('');
  const [percent, setPercent] = useState('');
  const [error, setError] = useState('');
  const load = async () => {
    try { setCoupons(await getCoupons()); } catch { Alert.alert('Erro', 'Falha ao carregar cupons.'); }
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  async function add() {
    const p = Number(percent);
    if (!/^[A-Za-z0-9]{4,15}$/.test(code.trim())) return setError('Código: 4 a 15 letras/números.');
    if (!(p > 0 && p <= 90)) return setError('Desconto entre 1% e 90%.');
    try {
      await addCoupon(code, p);
      setCode(''); setPercent(''); setError(''); load();
    } catch { setError('Este cupom já existe.'); }
  }

  return (
    <FlatList
      style={s.screen} contentContainerStyle={{ padding: 16 }} data={coupons} keyExtractor={(c) => String(c.id)}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <Card>
          <Text style={[s.title, { marginBottom: 12 }]}>Novo cupom</Text>
          <View style={s.row}>
            <Input placeholder="CÓDIGO" value={code} onChangeText={setCode} autoCapitalize="characters" style={{ flex: 1, marginRight: 8 }} />
            <Input placeholder="%" value={percent} onChangeText={setPercent} keyboardType="numeric" style={{ width: 70 }} />
          </View>
          {!!error && <Text style={[s.error, { marginBottom: 8 }]}>{error}</Text>}
          <Button title="Criar cupom" icon="pricetag-outline" onPress={add} />
        </Card>
      }
      renderItem={({ item }) => (
        <Card style={[s.row, { justifyContent: 'space-between' }]}>
          <View style={s.row}>
            <Ionicons name="pricetag" size={22} color={item.active ? colors.primary : colors.muted} />
            <View style={{ marginLeft: 10 }}>
              <Text style={{ fontWeight: '800', color: colors.dark }}>{item.code}</Text>
              <Text style={s.muted}>{item.percent}% de desconto</Text>
            </View>
          </View>
          <Switch value={!!item.active} onValueChange={async (v) => { await toggleCoupon(item.id, v); load(); }} trackColor={{ true: colors.primary }} />
        </Card>
      )}
    />
  );
}

// ---------- Painel (resumo + avaliações) ----------
export function AdminDashboardScreen() {
  const [orders, setOrders] = useState([]);
  useFocusEffect(useCallback(() => { getAllOrders().then(setOrders).catch(() => Alert.alert('Erro', 'Falha ao carregar o painel.')); }, []));
  const revenue = orders.reduce((t, o) => t + o.total, 0);
  const rated = orders.filter((o) => o.rating_order);
  const avg = (k) => (rated.length ? rated.reduce((t, o) => t + o[k], 0) / rated.length : 0);

  return (
    <FlatList
      style={s.screen} contentContainerStyle={{ padding: 16 }} data={rated} keyExtractor={(o) => String(o.id)}
      ListHeaderComponent={
        <>
          <View style={[s.row, { gap: 12 }]}>
            <Card style={{ flex: 1 }}><Text style={s.muted}>Pedidos</Text><Text style={[s.title, { fontSize: 26 }]}>{orders.length}</Text></Card>
            <Card style={{ flex: 1 }}><Text style={s.muted}>Faturamento</Text><Text style={[s.title, { fontSize: 20, color: colors.success }]}>{money(revenue)}</Text></Card>
          </View>
          <Card>
            <Text style={s.muted}>Nota média dos pedidos</Text><Stars value={Math.round(avg('rating_order'))} size={22} />
            <Text style={[s.muted, { marginTop: 8 }]}>Nota média dos entregadores</Text><Stars value={Math.round(avg('rating_courier'))} size={22} />
          </Card>
          <Text style={[s.title, { marginBottom: 8 }]}>Avaliações recentes</Text>
        </>
      }
      ListEmptyComponent={<Empty icon="star-outline" text="Sem avaliações ainda" />}
      renderItem={({ item }) => (
        <Card>
          <Text style={{ fontWeight: '700' }}>#{item.id} • {item.client}</Text>
          <Stars value={item.rating_order} size={18} />
          {!!item.comment && <Text style={s.muted}>"{item.comment}"</Text>}
        </Card>
      )}
    />
  );
}

// ---------- Perfil (todos os perfis) ----------
export function ProfileScreen() {
  const { user, logout, updatePhoto } = useAuth();
  const [camera, setCamera] = useState(false);
  const save = async (photo) => {
    try { await updatePhoto(photo); } catch { Alert.alert('Erro', 'Não foi possível salvar a foto.'); }
  };
  return (
    <View style={[s.screen, { padding: 16 }]}>
      <Card style={{ alignItems: 'center', paddingVertical: 32 }}>
        <Pressable onPress={() => setCamera(true)}>
          {user.photo ? (
            <Image source={{ uri: user.photo }} style={{ width: 90, height: 90, borderRadius: 45 }} />
          ) : (
            <View style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800' }}>{user.name[0]}</Text>
            </View>
          )}
          <View style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: colors.dark, borderRadius: 14, padding: 5 }}>
            <Ionicons name="camera" size={16} color="#fff" />
          </View>
        </Pressable>
        <Text style={[s.title, { marginTop: 12, fontSize: 22 }]}>{user.name}</Text>
        <Text style={s.muted}>{user.email}</Text>
        <Text style={{ marginTop: 8, color: colors.primary, fontWeight: '700', textTransform: 'uppercase' }}>{user.role}</Text>
      </Card>
      <Button title="Sair" icon="log-out-outline" variant="outline" onPress={logout} />
      <CameraCapture visible={camera} title="Foto de perfil" onClose={() => setCamera(false)} onCapture={save} />
    </View>
  );
}
