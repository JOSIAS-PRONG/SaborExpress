import { useCallback, useState } from 'react';
import { Alert, FlatList, Image, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { getOrdersByUser, getOrder, rateOrder } from '../database/db';
import { Button, Card, Empty, StatusBadge, Stars, s } from '../components/UI';
import { colors, money, STATUS } from '../theme';

// Lista de pedidos do cliente
export function MyOrdersScreen({ navigation }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try { setOrders(await getOrdersByUser(user.id)); } catch { Alert.alert('Erro', 'Falha ao carregar pedidos.'); } finally { setRefreshing(false); }
  };
  useFocusEffect(useCallback(() => { load(); }, []));

  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={{ padding: 16 }}
      data={orders}
      keyExtractor={(o) => String(o.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      ListEmptyComponent={<Empty icon="receipt-outline" text="Você ainda não fez pedidos" />}
      renderItem={({ item }) => (
        <Pressable onPress={() => navigation.navigate('OrderDetail', { id: item.id })}>
          <Card>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={s.title}>Pedido #{item.id}</Text>
              <StatusBadge status={item.status} />
            </View>
            <Text style={[s.muted, { marginVertical: 6 }]} numberOfLines={1}>
              {item.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
            </Text>
            <View style={[s.row, { justifyContent: 'space-between' }]}>
              <Text style={s.muted}>{item.created_at}</Text>
              <Text style={{ fontWeight: '800', color: colors.primary }}>{money(item.total)}</Text>
            </View>
          </Card>
        </Pressable>
      )}
    />
  );
}

// Acompanhamento + avaliação do pedido
export function OrderDetailScreen({ route }) {
  const [order, setOrder] = useState(null);
  const [ro, setRo] = useState(0);
  const [rc, setRc] = useState(0);
  const [comment, setComment] = useState('');

  const load = async () => setOrder(await getOrder(route.params.id));
  useFocusEffect(useCallback(() => { load(); }, []));

  async function submitRating() {
    if (!ro || !rc) return Alert.alert('Avaliação', 'Dê uma nota para o pedido e para o entregador.');
    try {
      await rateOrder(order.id, ro, rc, comment.trim());
      Alert.alert('Obrigado!', 'Sua avaliação foi registrada.');
      load();
    } catch { Alert.alert('Erro', 'Não foi possível salvar a avaliação.'); }
  }

  if (!order) return null;
  const steps = Object.keys(STATUS);
  const current = steps.indexOf(order.status);

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16 }}>
      <Card>
        <Text style={[s.title, { marginBottom: 12 }]}>Acompanhamento</Text>
        {steps.map((st, i) => (
          <View key={st} style={[s.row, { marginBottom: 10 }]}>
            <Ionicons name={i <= current ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={i <= current ? STATUS[st].color : colors.border} />
            <Text style={{ marginLeft: 10, color: i <= current ? colors.dark : colors.muted, fontWeight: i === current ? '800' : '400' }}>{STATUS[st].label}</Text>
          </View>
        ))}
        <Pressable onPress={load} style={[s.row, { marginTop: 4 }]}>
          <Ionicons name="refresh" size={16} color={colors.info} /><Text style={{ color: colors.info, marginLeft: 4 }}>Atualizar</Text>
        </Pressable>
      </Card>

      <Card>
        <Text style={[s.title, { marginBottom: 8 }]}>Itens</Text>
        {order.items.map((i) => (
          <Text key={i.key} style={{ color: colors.text, marginBottom: 4 }}>
            {i.emoji} {i.qty}x {i.name} — {money(i.price * i.qty)}{i.note ? `\n     Obs: ${i.note}` : ''}
          </Text>
        ))}
        <Text style={[s.muted, { marginTop: 8 }]}>📍 {order.address}</Text>
        <Text style={s.muted}>Pagamento: {order.payment.toUpperCase()} • Taxa {money(order.fee)}{order.discount ? ` • Desconto ${money(order.discount)}` : ''}</Text>
        <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 8, color: colors.dark }}>Total: {money(order.total)}</Text>
        {order.courier && <Text style={[s.muted, { marginTop: 4 }]}>🛵 Entregador: {order.courier}</Text>}
        {order.photo && <Image source={{ uri: order.photo }} style={{ height: 180, borderRadius: 12, marginTop: 12 }} />}
      </Card>

      {order.status === 'ENTREGUE' && (
        <Card>
          <Text style={[s.title, { marginBottom: 12 }]}>⭐ Avaliação</Text>
          {order.rating_order ? (
            <>
              <Text style={s.label}>Pedido</Text><Stars value={order.rating_order} />
              <Text style={[s.label, { marginTop: 8 }]}>Entregador</Text><Stars value={order.rating_courier} />
              {!!order.comment && <Text style={[s.muted, { marginTop: 8 }]}>"{order.comment}"</Text>}
            </>
          ) : (
            <>
              <Text style={s.label}>Como estava o pedido?</Text><Stars value={ro} onChange={setRo} />
              <Text style={[s.label, { marginTop: 12 }]}>E o entregador?</Text><Stars value={rc} onChange={setRc} />
              <TextInput value={comment} onChangeText={setComment} placeholder="Comentário (opcional)" placeholderTextColor={colors.muted}
                style={[s.input, { paddingVertical: 12, marginVertical: 12 }]} />
              <Button title="Enviar avaliação" onPress={submitRating} />
            </>
          )}
        </Card>
      )}
    </ScrollView>
  );
}
