import { useCallback, useState } from 'react';
import { Alert, FlatList, Linking, RefreshControl, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import CameraCapture from '../components/CameraCapture';
import { useAuth } from '../context/AuthContext';
import { getOrdersByStatus, getOrder, updateStatus } from '../database/db';
import { RESTAURANT, distanceKm } from '../services/api';
import { Button, Card, Empty, StatusBadge, s } from '../components/UI';
import { colors, money } from '../theme';

// Hook reutilizável para listas de pedidos por status
function useOrders(statuses) {
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const load = async () => {
    setRefreshing(true);
    try { setOrders(await getOrdersByStatus(statuses)); }
    catch { Alert.alert('Erro', 'Falha ao carregar pedidos.'); }
    finally { setRefreshing(false); }
  };
  // Atualiza ao abrir a tela e a cada 5s (novos pedidos aparecem sozinhos)
  useFocusEffect(useCallback(() => {
    load();
    const id = setInterval(async () => { try { setOrders(await getOrdersByStatus(statuses)); } catch {} }, 5000);
    return () => clearInterval(id);
  }, []));
  return { orders, refreshing, load };
}

const OrderItems = ({ order }) => order.items.map((i) => (
  <Text key={i.key} style={{ color: colors.text, fontSize: 15, marginBottom: 2 }}>
    {i.emoji} <Text style={{ fontWeight: '800' }}>{i.qty}x</Text> {i.name}
    {i.note ? <Text style={{ color: colors.primary }}>{`\n     ⚠ ${i.note}`}</Text> : null}
  </Text>
));

// ---------------- COZINHA ----------------
export function KitchenScreen() {
  const { orders, refreshing, load } = useOrders(['PENDENTE', 'EM_PREPARO']);
  const next = async (o) => {
    try { await updateStatus(o.id, o.status === 'PENDENTE' ? 'EM_PREPARO' : 'PRONTO'); load(); }
    catch { Alert.alert('Erro', 'Não foi possível atualizar o pedido.'); }
  };

  return (
    <FlatList
      style={s.screen} contentContainerStyle={{ padding: 16 }} data={orders} keyExtractor={(o) => String(o.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      ListEmptyComponent={<Empty icon="restaurant-outline" text="Nenhum pedido pendente 👨‍🍳" />}
      renderItem={({ item }) => (
        <Card style={{ borderLeftWidth: 5, borderLeftColor: item.status === 'PENDENTE' ? colors.warning : colors.info }}>
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
            <Text style={s.title}>#{item.id} • {item.client}</Text>
            <StatusBadge status={item.status} />
          </View>
          <OrderItems order={item} />
          <Text style={[s.muted, { marginVertical: 8 }]}>{item.created_at}</Text>
          <Button title={item.status === 'PENDENTE' ? 'Iniciar preparo' : 'Marcar como pronto'}
            icon={item.status === 'PENDENTE' ? 'flame-outline' : 'checkmark-done'} onPress={() => next(item)} />
        </Card>
      )}
    />
  );
}

// ---------------- ENTREGADOR ----------------
export function DeliveriesScreen({ navigation }) {
  const { user } = useAuth();
  const { orders, refreshing, load } = useOrders(['PRONTO', 'EM_ROTA']);
  const visible = orders.filter((o) => o.status === 'PRONTO' || o.courier_id === user.id);

  return (
    <FlatList
      style={s.screen} contentContainerStyle={{ padding: 16 }} data={visible} keyExtractor={(o) => String(o.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      ListEmptyComponent={<Empty icon="bicycle-outline" text="Nenhuma entrega disponível" />}
      renderItem={({ item }) => (
        <Card>
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 6 }]}>
            <Text style={s.title}>#{item.id} • {item.client}</Text>
            <StatusBadge status={item.status} />
          </View>
          <Text style={{ color: colors.text }}>📍 {item.address}</Text>
          <Text style={[s.muted, { marginVertical: 6 }]}>
            {distanceKm(RESTAURANT, { latitude: item.lat, longitude: item.lng }).toFixed(1)} km • Receber: {item.payment === 'dinheiro' ? money(item.total) : 'já pago'}
          </Text>
          {item.status === 'PRONTO' ? (
            <Button title="Aceitar entrega" icon="bicycle" onPress={async () => {
              await updateStatus(item.id, 'EM_ROTA', { courier_id: user.id });
              navigation.navigate('DeliveryMap', { id: item.id });
            }} />
          ) : (
            <Button title="Abrir mapa da entrega" icon="map-outline" onPress={() => navigation.navigate('DeliveryMap', { id: item.id })} />
          )}
        </Card>
      )}
    />
  );
}

export function DeliveryMapScreen({ route, navigation }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [camera, setCamera] = useState(false);
  useFocusEffect(useCallback(() => { getOrder(route.params.id).then(setOrder).catch(() => Alert.alert('Erro', 'Pedido não encontrado.')); }, []));
  if (!order) return null;

  const client = { latitude: order.lat, longitude: order.lng };
  const region = {
    latitude: (client.latitude + RESTAURANT.latitude) / 2,
    longitude: (client.longitude + RESTAURANT.longitude) / 2,
    latitudeDelta: Math.abs(client.latitude - RESTAURANT.latitude) * 2 + 0.02,
    longitudeDelta: Math.abs(client.longitude - RESTAURANT.longitude) * 2 + 0.02,
  };

  // Câmera: foto como comprovante de entrega
  async function finishWithPhoto(photo) {
    try {
      setLoading(true);
      await updateStatus(order.id, 'ENTREGUE', { photo });
      Alert.alert('Entrega concluída ✅', `Pedido #${order.id} entregue.`);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível concluir a entrega.');
    } finally { setLoading(false); }
  }

  const openGps = () => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${order.lat},${order.lng}`);

  return (
    <View style={s.screen}>
      <MapView style={{ flex: 1 }} initialRegion={region} showsUserLocation>
        <Marker coordinate={RESTAURANT} title="Restaurante" pinColor={colors.primary} />
        <Marker coordinate={client} title={order.address} pinColor={colors.success} />
        <Polyline coordinates={[RESTAURANT, client]} strokeColor={colors.primary} strokeWidth={4} lineDashPattern={[8, 6]} />
      </MapView>
      <View style={{ padding: 16, backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -24 }}>
        <Text style={s.title}>Pedido #{order.id}</Text>
        <Text style={[s.muted, { marginBottom: 12 }]}>📍 {order.address}</Text>
        <Button title="Navegar no Google Maps" icon="navigate" variant="outline" onPress={openGps} style={{ marginBottom: 10 }} />
        {order.status === 'EM_ROTA' && <Button title="Fotografar e confirmar entrega" icon="camera" onPress={() => setCamera(true)} loading={loading} />}
      </View>
      <CameraCapture visible={camera} title="Comprovante de entrega" onClose={() => setCamera(false)} onCapture={finishWithPhoto} />
    </View>
  );
}
