import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, STATUS } from '../theme';

export function Button({ title, onPress, loading, variant = 'primary', icon, style, disabled }) {
  const outline = variant === 'outline';
  return (
    <Pressable
      onPress={onPress}
      disabled={loading || disabled}
      style={({ pressed }) => [s.btn, outline && s.btnOutline, (pressed || disabled) && { opacity: 0.7 }, style]}>
      {loading ? (
        <ActivityIndicator color={outline ? colors.primary : '#fff'} />
      ) : (
        <View style={s.row}>
          {icon && <Ionicons name={icon} size={18} color={outline ? colors.primary : '#fff'} style={{ marginRight: 8 }} />}
          <Text style={[s.btnText, outline && { color: colors.primary }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Input({ label, error, icon, style, ...props }) {
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      {label && <Text style={s.label}>{label}</Text>}
      <View style={[s.input, error && { borderColor: colors.primary }]}>
        {icon && <Ionicons name={icon} size={18} color={colors.muted} style={{ marginRight: 8 }} />}
        <TextInput placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, paddingVertical: 12 }} {...props} />
      </View>
      {error && <Text style={s.error}>{error}</Text>}
    </View>
  );
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;

export function StatusBadge({ status }) {
  const st = STATUS[status] || STATUS.PENDENTE;
  return (
    <View style={[s.badge, { backgroundColor: st.color + '22' }]}>
      <Ionicons name={st.icon} size={14} color={st.color} />
      <Text style={{ color: st.color, fontWeight: '700', fontSize: 12, marginLeft: 4 }}>{st.label}</Text>
    </View>
  );
}

export function Stars({ value = 0, onChange, size = 28 }) {
  return (
    <View style={s.row}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onChange?.(n)} disabled={!onChange}>
          <Ionicons name={n <= value ? 'star' : 'star-outline'} size={size} color="#FFB703" style={{ marginRight: 4 }} />
        </Pressable>
      ))}
    </View>
  );
}

export function Empty({ icon, text }) {
  return (
    <View style={{ alignItems: 'center', marginTop: 80 }}>
      <Ionicons name={icon} size={64} color={colors.border} />
      <Text style={{ color: colors.muted, marginTop: 12, fontSize: 16 }}>{text}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.primary },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  label: { fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12 },
  error: { color: colors.primary, fontSize: 12, marginTop: 4 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  screen: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 18, fontWeight: '800', color: colors.dark },
  muted: { color: colors.muted },
});
