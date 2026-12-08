import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { colors } from '../theme';
import { LoginScreen, RegisterScreen } from '../screens/AuthScreens';
import MenuScreen from '../screens/MenuScreen';
import CartScreen from '../screens/CartScreen';
import { MyOrdersScreen, OrderDetailScreen } from '../screens/OrdersScreens';
import { KitchenScreen, DeliveriesScreen, DeliveryMapScreen } from '../screens/StaffScreens';
import { AdminProductsScreen, ProductFormScreen, AdminCouponsScreen, AdminDashboardScreen, ProfileScreen } from '../screens/AdminScreens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const header = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '800' },
};

// Abas por perfil: [nome, componente, ícone]
const TABS = {
  cliente: [['Cardápio', MenuScreen, 'restaurant'], ['Carrinho', CartScreen, 'cart'], ['Pedidos', MyOrdersScreen, 'receipt'], ['Perfil', ProfileScreen, 'person']],
  cozinha: [['Cozinha', KitchenScreen, 'flame'], ['Perfil', ProfileScreen, 'person']],
  entregador: [['Entregas', DeliveriesScreen, 'bicycle'], ['Perfil', ProfileScreen, 'person']],
  admin: [['Painel', AdminDashboardScreen, 'stats-chart'], ['Produtos', AdminProductsScreen, 'fast-food'], ['Cupons', AdminCouponsScreen, 'pricetags'], ['Perfil', ProfileScreen, 'person']],
};

function RoleTabs() {
  const { user } = useAuth();
  const { count } = useCart();
  return (
    <Tab.Navigator
      screenOptions={{ ...header, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6 } }}>
      {(TABS[user.role] || TABS.cliente).map(([name, Comp, icon]) => (
        <Tab.Screen key={name} name={name} component={Comp}
          options={{
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? icon : `${icon}-outline`} size={24} color={color} />,
            tabBarBadge: name === 'Carrinho' && count > 0 ? count : undefined,
          }} />
      ))}
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const { user } = useAuth();
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={header}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: 'Cadastro' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Home" component={RoleTabs} options={{ headerShown: false }} />
            <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={({ route }) => ({ title: `Pedido #${route.params.id}` })} />
            <Stack.Screen name="DeliveryMap" component={DeliveryMapScreen} options={{ title: 'Rota da entrega' }} />
            <Stack.Screen name="ProductForm" component={ProductFormScreen} options={({ route }) => ({ title: route.params?.product ? 'Editar produto' : 'Novo produto' })} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
