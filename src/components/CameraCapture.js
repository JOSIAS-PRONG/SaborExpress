import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './UI';
import { colors } from '../theme';

/**
 * Câmera do dispositivo (expo-camera).
 * Retorna a foto em base64 (data URI) para ser salva no SQLite,
 * evitando perder a imagem quando o cache do app é limpo.
 */
export default function CameraCapture({ visible, onClose, onCapture, title = 'Tirar foto' }) {
  const ref = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState('back');
  const [busy, setBusy] = useState(false);

  async function take() {
    if (!ref.current || busy) return;
    setBusy(true);
    try {
      const photo = await ref.current.takePictureAsync({ quality: 0.3, base64: true });
      onCapture(`data:image/jpeg;base64,${photo.base64}`);
      onClose();
    } catch (e) {
      alert('Falha ao capturar a foto: ' + e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {!permission?.granted ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000' }}>
          <Ionicons name="camera-outline" size={64} color="#fff" style={{ alignSelf: 'center' }} />
          <Text style={{ color: '#fff', textAlign: 'center', marginVertical: 16 }}>Precisamos da permissão da câmera.</Text>
          <Button title="Permitir câmera" onPress={requestPermission} />
          <Button title="Cancelar" variant="outline" style={{ marginTop: 10 }} onPress={onClose} />
        </View>
      ) : (
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView ref={ref} style={{ flex: 1 }} facing={facing} />
          <View style={{ position: 'absolute', top: 50, left: 0, right: 0, alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 }}>{title}</Text>
          </View>
          <View style={{ position: 'absolute', bottom: 40, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
            <Pressable onPress={onClose}><Ionicons name="close-circle" size={48} color="#fff" /></Pressable>
            <Pressable onPress={take} style={{ width: 80, height: 80, borderRadius: 40, borderWidth: 5, borderColor: '#fff', backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              {busy ? <ActivityIndicator color="#fff" /> : <Ionicons name="camera" size={34} color="#fff" />}
            </Pressable>
            <Pressable onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}><Ionicons name="camera-reverse" size={44} color="#fff" /></Pressable>
          </View>
        </View>
      )}
    </Modal>
  );
}
