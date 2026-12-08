# 🛵 SaborExpress — Sistema de Delivery para Restaurantes

Aplicativo mobile em **React Native + Expo** (Tema 3). Ele atende 4 perfis: **cliente, cozinha, entregador e administrador**.

## Como rodar
```bash
npm install
npx expo start
```
Escaneie o QR Code com o app **Expo Go**. O celular e o PC precisam estar na mesma rede Wi-Fi. Se não funcionar, rode `npx expo start --tunnel`.

### Usuários de teste (senha `123456`)
| Perfil | E-mail |
|---|---|
| Cliente | cliente@app.com |
| Cozinha | cozinha@app.com |
| Entregador | entregador@app.com |
| Admin | admin@app.com |

Cupons prontos: `BEMVINDO10` e `UTFPR20`. Um cartão terminado em `0000` simula um pagamento recusado.

## Requisitos da disciplina
| Requisito | Onde está |
|---|---|
| React Navigation (Stack + Tabs) | `src/navigation/index.js` |
| Gerenciamento de estado (Context API) | `src/context/AuthContext.js`, `CartContext.js` |
| FlatList / SectionList | Cardápio usa `SectionList` (`MenuScreen.js`); pedidos, carrinho e cupons usam `FlatList` |
| APIs externas + requisições assíncronas | **ViaCEP** (endereço pelo CEP) e **OpenStreetMap Nominatim** (coordenadas do endereço) em `src/services/api.js`, com `async/await`, timeout e tratamento de erro |
| AsyncStorage | Sessão do usuário (login automático), carrinho e último endereço de entrega |
| SQLite | `src/database/db.js`: usuários (senha com hash SHA-256), produtos, cupons, pedidos e avaliações |
| Câmera | `expo-camera` em `src/components/CameraCapture.js`: foto de perfil, foto do produto (admin) e comprovante de entrega (entregador). As fotos ficam salvas em base64 no SQLite |
| GPS e mapas | `expo-location` (localização do cliente) e `react-native-maps` (mapa e rota do entregador) |
| Erros e validações | Formulários validados, `try/catch` e alertas |

## Requisitos do tema
1. Cadastro e login: `AuthScreens.js`
2. Cardápio atualizado, vindo do SQLite e recarregado ao abrir a tela ou puxar para atualizar
3. Pedido personalizado com quantidade e observações (modal do produto)
4. Taxa de entrega automática: R$ 5 + R$ 1,50/km (máximo R$ 30). A distância (Haversine) é calculada pelo endereço do CEP ou pelo GPS
5. Gateway de pagamento simulado (PIX, cartão ou dinheiro): `processPayment`
6. Cozinha vê os pedidos pendentes e avança o status
7. Entregador aceita o pedido, vê o mapa e confirma a entrega com foto
8. Admin gerencia promoções (preço promocional), produtos e cupons
9. Cliente avalia o pedido e o entregador (estrelas + comentário)

## Camada de dados (backend local)
O app não depende de servidor: o **SQLite funciona como backend local**, e todo o acesso ao banco fica isolado em `src/database/db.js` (equivalente a um repositório/DAO). As telas nunca escrevem SQL. Com isso:
- as consultas são parametrizadas (`?`), o que evita SQL injection;
- as senhas são salvas com hash SHA-256 (`expo-crypto`) e a sessão no AsyncStorage não guarda a senha;
- a cozinha e o entregador veem os pedidos atualizados a cada 5 segundos.

## Estrutura
```
src/
  components/           UI.js (componentes reutilizáveis) e CameraCapture.js (câmera)
  context/              estado global (auth, carrinho)
  database/db.js        SQLite
  navigation/           rotas por perfil
  screens/              telas
  services/api.js       APIs externas, GPS, cálculo da taxa, pagamento e AsyncStorage
  theme.js              cores e status
```

## Roteiro de demonstração
1. Entrar como **cliente**, adicionar itens com observação, buscar o CEP, calcular a taxa pelo GPS, aplicar o cupom e pagar.
2. Sair e entrar como **cozinha**: Iniciar preparo, depois Marcar como pronto.
3. Entrar como **entregador**: Aceitar entrega, ver o mapa e tirar a foto para confirmar.
4. Entrar como **cliente**: abrir o pedido e avaliar.
5. Entrar como **admin**: ver o painel, criar uma promoção e um cupom.
