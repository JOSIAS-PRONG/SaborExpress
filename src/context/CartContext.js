import { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CartContext = createContext();
const KEY = '@saborexpress:cart';

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  // Carrinho persistido localmente (AsyncStorage)
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v && setItems(JSON.parse(v)));
  }, []);
  useEffect(() => {
    AsyncStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  // Cada item tem uma chave própria (produto + observação), permitindo pedidos personalizados
  function addItem(product, qty, note) {
    const key = `${product.id}-${note.trim()}`;
    const price = product.promo_price || product.price;
    setItems((prev) => {
      const found = prev.find((i) => i.key === key);
      if (found) return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + qty } : i));
      return [...prev, { key, id: product.id, name: product.name, emoji: product.emoji, price, qty, note: note.trim() }];
    });
  }

  const changeQty = (key, delta) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0));

  const clear = () => setItems([]);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return (
    <CartContext.Provider value={{ items, addItem, changeQty, clear, subtotal, count }}>{children}</CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
