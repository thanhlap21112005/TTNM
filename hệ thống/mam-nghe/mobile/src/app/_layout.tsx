import { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { router, Stack, useRootNavigationState, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { session, useSession } from '@/lib/api';
import { C } from '@/lib/theme';

/** Các màn không cần đăng nhập (User flow 01). */
const PUBLIC = new Set(['', 'index', 'dang-nhap', 'dang-ky', 'quen-mat-khau']);

export default function RootLayout() {
  const token = useSession(); // null = đang đọc phiên đăng nhập đã lưu
  const segments = useSegments();
  const navReady = !!useRootNavigationState()?.key;
  const first = (segments[0] as string | undefined) ?? '';

  useEffect(() => { session.load(); }, []);

  // Chưa đăng nhập (hoặc phiên hết hạn → API trả 401) mà đang ở màn cần đăng nhập → về màn Chào mừng.
  useEffect(() => {
    if (token === null || !navReady) return;
    if (!token && !PUBLIC.has(first)) router.replace('/');
  }, [token, first, navReady]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={frame.outer}>
      <View style={frame.inner}>
      {token === null ? (
        // Chưa đọc xong phiên đăng nhập: chưa dựng màn nào để màn đầu tiên không gọi API khi thiếu token.
        <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      ) : (
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="trac-nghiem" options={{ gestureEnabled: false }} />
      </Stack>
      )}
      </View>
      </View>
    </SafeAreaProvider>
  );
}

/** Trên trình duyệt máy tính: hiển thị app trong khung rộng tối đa 480 px ở giữa màn hình (giống bản PWA). */
const web = Platform.OS === 'web';
const frame = {
  outer: { flex: 1, backgroundColor: web ? '#E9EFEB' : C.bg, alignItems: 'center' as const },
  inner: { flex: 1, width: '100%' as const, maxWidth: web ? 480 : undefined, backgroundColor: C.bg, overflow: 'hidden' as const,
    ...(web ? { boxShadow: '0 0 40px rgba(18, 61, 50, 0.10)' } : {}) },
};
