import { useLocalSearchParams } from 'expo-router';
import { CareerDetail } from '@/screens/careers';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CareerDetail key={String(id)} id={String(id)} />;
}
