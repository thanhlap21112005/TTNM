import type { ComponentProps } from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * 5 tab chính — sắp theo hành trình của sinh viên:
 * Trang chủ → Khám phá nghề (flow 02–05) → Lộ trình kỹ năng (flow 06–07) → Cơ hội (flow 08, 10) → Cá nhân (flow 01, 09).
 */
const TABS: { name: string; title: string; icon: IconName; iconOn: IconName }[] = [
  { name: 'trang-chu', title: 'Trang chủ', icon: 'home-outline', iconOn: 'home' },
  { name: 'kham-pha', title: 'Khám phá', icon: 'compass-outline', iconOn: 'compass' },
  { name: 'lo-trinh', title: 'Lộ trình', icon: 'map-outline', iconOn: 'map' },
  { name: 'co-hoi', title: 'Cơ hội', icon: 'briefcase-outline', iconOn: 'briefcase' },
  { name: 'ca-nhan', title: 'Cá nhân', icon: 'person-circle-outline', iconOn: 'person-circle' },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: '#7F948E',
        tabBarLabelStyle: { fontSize: 11.5, fontWeight: '700' },
        tabBarStyle: {
          backgroundColor: C.white, borderTopColor: C.line,
          height: 62 + insets.bottom, paddingTop: 6, paddingBottom: Platform.OS === 'ios' ? insets.bottom : Math.max(insets.bottom, 8),
        },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      {TABS.map(t => (
        <Tabs.Screen key={t.name} name={t.name} options={{
          title: t.title,
          tabBarAccessibilityLabel: t.title,
          tabBarIcon: ({ color, focused, size }) => <Ionicons name={focused ? t.iconOn : t.icon} size={size ?? 24} color={String(color)} />,
        }} />
      ))}
    </Tabs>
  );
}
