export const colors = {
  primary: '#E63946',
  primaryDark: '#C1121F',
  dark: '#1D1D1F',
  text: '#2B2D42',
  muted: '#8D99AE',
  bg: '#F6F7FB',
  card: '#FFFFFF',
  border: '#E9ECF2',
  success: '#2A9D8F',
  warning: '#F4A261',
  info: '#457B9D',
};

export const STATUS = {
  PENDENTE: { label: 'Pendente', color: colors.warning, icon: 'time-outline' },
  EM_PREPARO: { label: 'Em preparo', color: colors.info, icon: 'flame-outline' },
  PRONTO: { label: 'Pronto p/ entrega', color: '#6A4C93', icon: 'checkmark-done-outline' },
  EM_ROTA: { label: 'Saiu para entrega', color: colors.primary, icon: 'bicycle-outline' },
  ENTREGUE: { label: 'Entregue', color: colors.success, icon: 'home-outline' },
};

export const money = (v) => `R$ ${Number(v || 0).toFixed(2).replace('.', ',')}`;
