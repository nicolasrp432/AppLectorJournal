import React from 'react';
import { Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDevice } from '../../lib/offline';
import { useTrail } from '../../store/useTrail';
import { u } from './ui';

export function OfflineStatus({ compact = false }: { compact?: boolean }) {
  const { online, shell } = useDevice();
  const owner = useTrail((s) => s.owner);
  if (Platform.OS !== 'web' || (compact && online)) return null;
  const ready = shell === 'ready';
  const label = !online
    ? 'Sin conexión'
    : ready
      ? 'Listo para practicar sin conexión'
      : shell === 'preparing'
        ? 'Preparando el modo sin conexión…'
        : 'Modo sin conexión no disponible';
  const description = !online
    ? !owner || owner === 'guest' || owner === 'local'
      ? 'El progreso de invitado se queda aquí.'
      : 'Tu progreso se guarda aquí. Al volver la red se sincronizará según tus ajustes.'
    : ready
      ? 'En Biblioteca, descarga los libros que quieras llevar contigo.'
      : shell === 'preparing'
        ? 'Mantén la app abierta hasta que termine la descarga.'
        : 'Abre la app con internet y comprueba el espacio disponible en tu navegador.';
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: '#E7F1E9',
        flexDirection: 'row',
        gap: 10,
        alignItems: 'center',
        borderRadius: compact ? 0 : 16,
      }}
    >
      <Ionicons
        name={
          !online
            ? 'cloud-offline-outline'
            : ready
              ? 'checkmark-circle-outline'
              : 'download-outline'
        }
        size={19}
        color="#17533F"
      />
      <View style={{ flex: 1 }}>
        <Text style={[u.note, { color: '#17533F', fontWeight: '700' }]}>{label}</Text>
        {(!compact || !online) && <Text style={[u.note, { color: '#315A4E' }]}>{description}</Text>}
      </View>
    </View>
  );
}
