import { Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { C } from '@/lib/theme';

/* Minh họa màn Chào mừng: người đứng giữa vòng tròn, thẻ “Đúng nghề ✓”. */
export function WelcomeArt({ size = 280 }: { size?: number }) {
  return (
    <Svg viewBox="0 0 320 300" width={size} height={(size * 300) / 320} accessibilityLabel="Minh họa sinh viên tìm đúng nghề">
      <Circle cx="160" cy="150" r="146" fill="#E5F4EA" />
      <Circle cx="160" cy="150" r="120" fill="#C7E6D1" opacity={0.7} />
      <Rect x="22" y="160" width="66" height="66" rx="14" fill="#3E9A71" />
      <Rect x="34" y="172" width="42" height="42" rx="8" fill="#C6E0B8" />
      <Rect x="112" y="66" width="80" height="210" rx="40" fill="#fff" />
      <Circle cx="152" cy="80" r="26" fill="#1D5749" />
      <Rect x="128" y="100" width="56" height="70" rx="26" fill="#F4C59D" />
      <Rect x="110" y="140" width="88" height="80" rx="24" fill="#133D31" />
      <Rect x="136" y="222" width="14" height="44" rx="7" fill="#087F65" />
      <Rect x="156" y="222" width="14" height="44" rx="7" fill="#087F65" />
      <Rect x="208" y="132" width="88" height="70" rx="14" fill="#fff" />
      <SvgText x="252" y="158" textAnchor="middle" fontSize="10" fontWeight="800" fill="#087F65">ĐÚNG NGHỀ</SvgText>
      <Path d="M240 176l8 8 16-16" stroke="#087F65" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SproutArt({ size = 110 }: { size?: number }) {
  return (
    <Svg viewBox="0 0 120 120" width={size} height={size}>
      <Circle cx="60" cy="60" r="60" fill="#DDEFE4" />
      <Rect x="57" y="38" width="5" height="70" rx="2.5" fill="#087F65" />
      <Rect x="64" y="28" width="42" height="22" rx="11" fill="#087F65" />
      <Rect x="20" y="44" width="42" height="20" rx="10" fill="#3E9A71" />
      <Rect x="64" y="62" width="38" height="20" rx="10" fill="#087F65" />
      <Rect x="14" y="76" width="38" height="18" rx="9" fill="#3E9A71" />
    </Svg>
  );
}

/** Vòng tròn phần trăm (màn Kết quả kỹ năng). */
export function Ring({ value, label, size = 160 }: { value: number; label: string; size?: number }) {
  const r = 52, c = 2 * Math.PI * r;
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', alignSelf: 'center', width: size, height: size }} accessibilityLabel={`${label}: ${value}%`}>
      <Svg viewBox="0 0 120 120" width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx="60" cy="60" r={r} fill="none" stroke="#E5F4EA" strokeWidth="9" />
        <Circle cx="60" cy="60" r={r} fill="none" stroke="#087F65" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      </Svg>
      <Text style={{ fontSize: 34, fontWeight: '800', color: C.ink }}>{value}%</Text>
      <Text style={{ fontSize: 11.5, color: C.muted, textAlign: 'center', maxWidth: size * 0.6 }}>{label}</Text>
    </View>
  );
}

export type Nearby = {
  groups: { careerId: number; name: string; code?: string | null; count: number; minKm: number | null; maxKm: number | null; remote: boolean; tag: string }[];
  points: { jobId: number; careerId: number; code?: string | null; lat: number; lng: number }[];
  center: { lat: number; lng: number } | null; home: { lat: number; lng: number; name: string } | null; radiusKm: number; wards: { id: number; name: string }[];
};

/** Bản đồ minh họa (đường chim bay) quanh khu vực đã chọn – màn 33. */
export function MiniMap({ d, width }: { d: Nearby; width: number }) {
  if (!d.center) return null;
  const center = d.center;
  const W = width, H = Math.round(width * 0.52), kmPerDegLat = 111, kmPerDegLng = 111 * Math.cos((center.lat * Math.PI) / 180);
  const scale = (Math.min(W, H) / 2 - 18) / Math.max(d.radiusKm, 3);
  const xy = (p: { lat: number; lng: number }) => ({ x: W / 2 + (p.lng - center.lng) * kmPerDegLng * scale, y: H / 2 - (p.lat - center.lat) * kmPerDegLat * scale });
  const byWard = new Map<string, { x: number; y: number; n: number; code: string }>();
  for (const p of d.points) {
    const k = `${p.lat},${p.lng}`; const pos = xy(p);
    byWard.set(k, { ...pos, n: (byWard.get(k)?.n ?? 0) + 1, code: p.code ?? '' });
  }
  const me = xy(d.home ?? center);
  return (
    <Svg width={W} height={H} accessibilityLabel={`Bản đồ minh họa: ${d.points.length} tin trong bán kính ${d.radiusKm} km`}>
      <Rect width={W} height={H} rx="18" fill="#DCEBE0" />
      <Path d={`M-10 ${H * 0.68} C ${W * 0.3} ${H * 0.55}, ${W * 0.6} ${H * 0.9}, ${W + 10} ${H * 0.75}`} stroke="#B9DBE8" strokeWidth="22" fill="none" />
      <Path d={`M0 ${H * 0.35} H${W}`} stroke="#fff" strokeWidth="7" />
      <Path d={`M${W * 0.34} 0 V${H}`} stroke="#fff" strokeWidth="7" />
      <Path d={`M${W * 0.72} 0 V${H}`} stroke="#fff" strokeWidth="6" />
      <Circle cx={W / 2} cy={H / 2} r={d.radiusKm * scale} fill="rgba(8,127,101,0.10)" stroke="#087F65" strokeDasharray="4 4" />
      {[...byWard.values()].map((p, i) => (
        <G key={i}>
          <Circle cx={p.x} cy={p.y} r="14" fill="#087F65" />
          <SvgText x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">{p.n}</SvgText>
          <SvgText x={p.x} y={p.y + 27} textAnchor="middle" fontSize="9" fontWeight="800" fill="#123D32">{p.code}</SvgText>
        </G>
      ))}
      <Circle cx={me.x} cy={me.y} r="10" fill="#fff" />
      <Circle cx={me.x} cy={me.y} r="6" fill="#123D32" />
      <SvgText x={me.x} y={me.y - 14} textAnchor="middle" fontSize="9" fontWeight="800" fill="#123D32">Bạn</SvgText>
      <SvgText x={W - 10} y={H - 10} textAnchor="end" fontSize="9" fill="#647D77">Bản đồ minh họa • đường chim bay</SvgText>
    </Svg>
  );
}
