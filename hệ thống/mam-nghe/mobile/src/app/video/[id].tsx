import { useLocalSearchParams } from 'expo-router';
import { VideoPage } from '@/screens/careers';

export default function Route() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VideoPage key={String(id)} id={String(id)} />;
}
