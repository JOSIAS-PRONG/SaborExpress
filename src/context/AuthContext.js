import { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { findUser, createUser, updateUserPhoto } from '../database/db';

const AuthContext = createContext();
const KEY = '@saborexpress:user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restaura a sessão salva no AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => v && setUser(JSON.parse(v)))
      .finally(() => setLoading(false));
  }, []);

  const persist = async (u) => {
    setUser(u);
    await AsyncStorage.setItem(KEY, JSON.stringify(u));
  };

  async function login(email, password) {
    const u = await findUser(email, password);
    if (!u) throw new Error('E-mail ou senha inválidos.');
    await persist(u);
  }

  async function register(name, email, password) {
    try {
      await persist(await createUser(name, email, password));
    } catch (e) {
      throw new Error(String(e).includes('UNIQUE') ? 'Este e-mail já está cadastrado.' : 'Erro ao cadastrar.');
    }
  }

  async function updatePhoto(photo) {
    await updateUserPhoto(user.id, photo);
    await persist({ ...user, photo });
  }

  async function logout() {
    setUser(null);
    await AsyncStorage.removeItem(KEY);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updatePhoto }}>{children}</AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
