import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, Pressable } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Button, Input, s } from '../components/UI';
import { colors } from '../theme';

const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e.trim());

function Header({ subtitle }) {
  return (
    <View style={{ alignItems: 'center', marginBottom: 32 }}>
      <Text style={{ fontSize: 64 }}>🛵</Text>
      <Text style={{ fontSize: 32, fontWeight: '900', color: colors.primary }}>SaborExpress</Text>
      <Text style={s.muted}>{subtitle}</Text>
    </View>
  );
}

const Wrapper = ({ children }) => (
  <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  </KeyboardAvoidingView>
);

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    const e = {};
    if (!emailOk(email)) e.email = 'Informe um e-mail válido.';
    if (password.length < 6) e.password = 'A senha deve ter ao menos 6 caracteres.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setErrors({ general: err.message });
    } finally {
      setLoading(false);
    }
  }

  const quick = (role) => { setEmail(`${role}@app.com`); setPassword('123456'); };

  return (
    <Wrapper>
      <Header subtitle="Seu restaurante favorito, sem intermediários" />
      <Input label="E-mail" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" error={errors.email} />
      <Input label="Senha" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry error={errors.password} />
      {errors.general && <Text style={[s.error, { textAlign: 'center', marginBottom: 8 }]}>{errors.general}</Text>}
      <Button title="Entrar" onPress={handleLogin} loading={loading} />
      <Button title="Criar conta" variant="outline" style={{ marginTop: 12 }} onPress={() => navigation.navigate('Register')} />

      <Text style={[s.muted, { textAlign: 'center', marginTop: 28, marginBottom: 8 }]}>Acesso rápido (demo) — senha 123456</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {['cliente', 'cozinha', 'entregador', 'admin'].map((r) => (
          <Pressable key={r} onPress={() => quick(r)} style={{ backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: colors.text, fontWeight: '600' }}>{r}</Text>
          </Pressable>
        ))}
      </View>
    </Wrapper>
  );
}

export function RegisterScreen() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm({ ...form, [k]: v });

  async function handleRegister() {
    const e = {};
    if (form.name.trim().length < 3) e.name = 'Informe seu nome completo.';
    if (!emailOk(form.email)) e.email = 'Informe um e-mail válido.';
    if (form.password.length < 6) e.password = 'Mínimo de 6 caracteres.';
    if (form.password !== form.confirm) e.confirm = 'As senhas não conferem.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
    } catch (err) {
      setErrors({ general: err.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Wrapper>
      <Header subtitle="Crie sua conta de cliente" />
      <Input label="Nome" icon="person-outline" value={form.name} onChangeText={set('name')} error={errors.name} />
      <Input label="E-mail" icon="mail-outline" value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" error={errors.email} />
      <Input label="Senha" icon="lock-closed-outline" value={form.password} onChangeText={set('password')} secureTextEntry error={errors.password} />
      <Input label="Confirmar senha" icon="lock-closed-outline" value={form.confirm} onChangeText={set('confirm')} secureTextEntry error={errors.confirm} />
      {errors.general && <Text style={[s.error, { textAlign: 'center', marginBottom: 8 }]}>{errors.general}</Text>}
      <Button title="Cadastrar" onPress={handleRegister} loading={loading} />
    </Wrapper>
  );
}
