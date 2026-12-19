import { useLocalSearchParams } from 'expo-router';
import { ApplicationStatusPage } from '@/screens/jobs';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApplicationStatusPage key={String(id)} id={String(id)} />;
}
