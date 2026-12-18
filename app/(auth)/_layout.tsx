import { useReduced,paper } from '../../components/quests/ui';
import { Stack } from 'expo-router';

export default function AuthLayout() {
  const reduced=useReduced();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle:{backgroundColor:paper},animation:reduced?'none':'fade_from_bottom',
      }}
    />
  );
}
