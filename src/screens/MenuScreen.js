import { useCallback, useMemo, useState } from 'react';
import { Image, Modal, Pressable, SectionList, Text, TextInput, View, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getProducts } from '../database/db';
import { useCart } from '../context/CartContext';
import { Button, Empty, Input, s } from '../components/UI';
import { colors, money } from '../theme';

export function ProductThumb({ item, size = 64 }) {
  return item.image ? (
    <Image source={{ uri: item.image }} style={{ width: size, height: size, borderRadius: 14 }} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.5 }}>{item.emoji}</Text>
    </View>
  );
}

export default function MenuScreen() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setRefreshing(true);
    try { setProducts(await getProducts()); } catch { alert('Falha ao carregar o cardápio.'); } finally { setRefreshing(false); }
  };
  // Recarrega sempre que a tela ganha foco → cardápio sempre atualizado
  useFocusEffect(useCallback(() => { load(); }, []));

  const sections = useMemo(() => {
    const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
    const groups = {};
    filtered.forEach((p) => (groups[p.category] ??= []).push(p));
    const promos = filtered.filter((p) => p.promo_price);
    const list = Object.keys(groups).map((title) => ({ title, data: groups[title] }));
    return promos.length ? [{ title: '🔥 Promoções', data: promos }, ...list] : list;
  }, [products, search]);

  return (
    <View style={s.screen}>
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Input icon="search-outline" placeholder="Buscar no cardápio..." value={search} onChangeText={setSearch} />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(item, i) => `${item.id}-${i}`}
        contentContainerStyle={{ padding: 16, paddingTop: 0 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={<Empty icon="fast-food-outline" text="Nenhum produto encontrado" />}
        renderSectionHeader={({ section }) => <Text style={[s.title, { marginTop: 12, marginBottom: 8 }]}>{section.title}</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => setSelected(item)} style={[s.card, s.row, { padding: 12 }]}>
            <ProductThumb item={item} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '700', fontSize: 16, color: colors.dark }}>{item.name}</Text>
              <Text style={[s.muted, { fontSize: 13 }]} numberOfLines={2}>{item.description}</Text>
              <View style={[s.row, { marginTop: 4 }]}>
                <Text style={{ fontWeight: '800', color: colors.primary }}>{money(item.promo_price || item.price)}</Text>
                {item.promo_price && <Text style={[s.muted, { textDecorationLine: 'line-through', marginLeft: 8 }]}>{money(item.price)}</Text>}
              </View>
            </View>
            <Ionicons name="add-circle" size={30} color={colors.primary} />
          </Pressable>
        )}
      />
      <ProductModal product={selected} onClose={() => setSelected(null)} />
    </View>
  );
}

// Modal para montar o item personalizado (quantidade + observações)
function ProductModal({ product, onClose }) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  if (!product) return null;
  const close = () => { setQty(1); setNote(''); onClose(); };
  const price = product.promo_price || product.price;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
          <View style={{ alignItems: 'center' }}><ProductThumb item={product} size={110} /></View>
          <Text style={[s.title, { fontSize: 22, marginTop: 12 }]}>{product.name}</Text>
          <Text style={[s.muted, { marginBottom: 16 }]}>{product.description}</Text>
          <Text style={s.label}>Observações</Text>
          <TextInput value={note} onChangeText={setNote} placeholder="Ex.: sem cebola, ponto da carne..." placeholderTextColor={colors.muted}
            style={[s.input, { paddingVertical: 12, marginBottom: 16 }]} maxLength={100} />
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
            <View style={s.row}>
              <Pressable onPress={() => setQty(Math.max(1, qty - 1))}><Ionicons name="remove-circle-outline" size={34} color={colors.primary} /></Pressable>
              <Text style={{ fontSize: 20, fontWeight: '800', marginHorizontal: 16 }}>{qty}</Text>
              <Pressable onPress={() => setQty(qty + 1)}><Ionicons name="add-circle" size={34} color={colors.primary} /></Pressable>
            </View>
            <Text style={{ fontSize: 20, fontWeight: '800', color: colors.dark }}>{money(price * qty)}</Text>
          </View>
          <Button title="Adicionar ao carrinho" icon="cart-outline" onPress={() => { addItem(product, qty, note); close(); }} />
          <Button title="Cancelar" variant="outline" style={{ marginTop: 10 }} onPress={close} />
        </View>
      </View>
    </Modal>
  );
}
