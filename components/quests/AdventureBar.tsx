import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon as Ionicons } from '../ui/Icon';
import { router } from 'expo-router';
import { useAdventure } from './useAppearance';
import { activityReport } from '../../lib/activity';
import { useReader } from '../../store/useReaderSettings';
import { useSessionStore } from '../../store/useSessionStore';
import { useTrainingStatus } from '../../store/useTrainingSync';
import { useAccountStatus } from '../../store/useAccountSync';
import { useTrail } from '../../store/useTrail';
import { font, ink, u, useNow } from './ui';

export function useAdventureWeek() {
  const tick = useNow();
  const { trail, owner } = useTrail();
  const sessions = useSessionStore((s) => s.sessions);
  const dates = useReader().practiceTimes;
  return React.useMemo(
    () => activityReport(trail, owner, sessions, Math.max(Date.now(), tick), dates),
    [trail, owner, sessions, tick, dates],
  );
}
export function AdventureBar({ shop }: { shop: () => void }) {
  const { points } = useAdventure();
  const account = useAccountStatus();
  const training = useTrainingStatus();
  const valley = useTrail((s) => s.syncStatus);
  const loading =
    !!account.owner &&
    !points &&
    (account.status === 'off' ||
      account.status === 'busy' ||
      training.status === 'busy' ||
      valley === 'busy');
  const { streak } = useAdventureWeek();
  const style = { fontFamily: font.bodyBold, color: ink, fontSize: 16 };
  return (
    <View style={[u.row, { gap: 7 }]}>
      <Pressable
        accessibilityLabel={
          'Racha de ' + streak + (streak === 1 ? ' día' : ' días') + '. Ver progreso'
        }
        accessibilityRole="button"
        onPress={() => router.navigate('/(tabs)/progreso')}
        style={[u.row, { minWidth: 44, minHeight: 44, gap: 4 }]}
      >
        <Ionicons name="flame" color="#CF601E" size={22} />
        <Text style={style}>{streak}</Text>
      </Pressable>
      <View style={{ width: 1, height: 18, backgroundColor: '#A5AA96' }} />
      <Pressable
        accessibilityLabel={loading ? 'Recuperando XP. Abrir tienda' : points + ' XP. Abrir tienda'}
        accessibilityRole="button"
        onPress={shop}
        style={[u.row, { minHeight: 44, gap: 5, paddingHorizontal: 3 }]}
      >
        <Ionicons name="star" color="#CF890D" size={21} />
        <Text style={style}>{loading ? '…' : points} XP</Text>
      </Pressable>
    </View>
  );
}
