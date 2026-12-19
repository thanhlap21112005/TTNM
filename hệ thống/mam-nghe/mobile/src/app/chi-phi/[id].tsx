import { useLocalSearchParams } from 'expo-router';
import { LivingCost } from '@/screens/jobs';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LivingCost key={String(id)} id={String(id)} />;
}
