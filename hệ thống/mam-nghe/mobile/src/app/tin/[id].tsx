import { useLocalSearchParams } from 'expo-router';
import { JobDetail } from '@/screens/jobs';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <JobDetail key={String(id)} id={String(id)} />;
}
