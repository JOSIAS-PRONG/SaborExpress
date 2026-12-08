import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initDB } from './src/database/db';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import Navigation from './src/navigation';
import { colors } from './src/theme';

function Root() {
  const { loading } = useAuth();
  if (loading) return <Splash />;
  return <Navigation />;
}

const Splash = ({ error }) => (
  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
    <Text style={{ fontSize: 64 }}>🛵</Text>
    <Text style={{ color: '#fff', fontSize: 28, fontWeight: '900' }}>SaborExpress</Text>
    {error ? <Text style={{ color: '#fff', marginTop: 12 }}>{error}</Text> : <ActivityIndicator color="#fff" style={{ marginTop: 16 }} />}
  </View>
);

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    initDB().then(() => setReady(true)).catch((e) => setError('Erro ao iniciar banco: ' + e.message));
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!ready ? (
        <Splash error={error} />
      ) : (
        <AuthProvider>
          <CartProvider>
            <Root />
          </CartProvider>
        </AuthProvider>
      )}
    </SafeAreaProvider>
  );
}
