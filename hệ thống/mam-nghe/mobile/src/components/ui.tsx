import { Children, useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator, Animated, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, RefreshControl, ScrollView,
  StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { C, R, shadow, TOUCH } from '@/lib/theme';
import { COURSE_LINK_LABEL, feeText, type CostEstimate, type Course } from '@/lib/domain';

const WEB = Platform.OS === 'web';
export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.ink }: { name: IconName; size?: number; color?: string }) => <Ionicons name={name} size={size} color={color} />;

const TAB_ROUTES = ['/trang-chu', '/kham-pha', '/lo-trinh', '/co-hoi', '/ca-nhan'];
/** Mở màn mới; với 5 màn tab thì chuyển về tab sẵn có thay vì chồng thêm một bộ tab. */
export const go = (href: string) => (TAB_ROUTES.includes(href.split('?')[0]) ? router.navigate(href as never) : router.push(href as never));
export const replace = (href: string) => router.replace(href as never);
/** Xóa ngăn xếp rồi mở màn mới (sau đăng nhập, hoàn tất hồ sơ, đăng xuất) để nút quay lại không về màn cũ. */
export const resetTo = (href: string) => { if (router.canDismiss()) router.dismissAll(); router.replace(href as never); };
export const back = (fallback = '/trang-chu') => (router.canGoBack() ? router.back() : router.replace(fallback as never));

/* ---------- Chữ ---------- */
type TP = { children?: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };
export const T = ({ children, style, numberOfLines }: TP) => <Text style={[s.text, style]} numberOfLines={numberOfLines}>{children}</Text>;
export const Muted = ({ children, style, numberOfLines }: TP) => <Text style={[s.text, s.muted, style]} numberOfLines={numberOfLines}>{children}</Text>;
export const B = ({ children, style }: TP) => <Text style={[s.text, s.bold, style]}>{children}</Text>;
export const H2 = ({ children, style }: TP) => <Text style={[s.text, s.h2, style]} accessibilityRole="header">{children}</Text>;
export const Section = ({ children, right, icon }: { children: ReactNode; right?: ReactNode; icon?: IconName }) => (
  <View style={[s.between, { marginTop: 26, marginBottom: 12 }]}>
    <View style={[s.row, { flex: 1, gap: 8 }]}>
      {!!icon && <Ionicons name={icon} size={20} color={C.primary} />}
      <Text style={[s.text, s.section, { flexShrink: 1 }]} accessibilityRole="header">{children}</Text>
    </View>{right}
  </View>
);
export const Hint = ({ children, style }: TP) => <Text style={[s.text, s.hint, style]}>{children}</Text>;
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.row, style]}>{children}</View>;
export const Between = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.between, style]}>{children}</View>;
export const Gap = ({ h = 12 }: { h?: number }) => <View style={{ height: h }} />;
export const Hr = () => <View style={s.hr} />;

/* ---------- Khung màn hình ---------- */
type ScreenProps = {
  children: ReactNode;
  /** Nút hành động cố định ở đáy màn hình (vùng ngón cái). */
  footer?: ReactNode;
  /** Màn hình nằm trong tab (thanh tab đã lo phần an toàn phía dưới). */
  tab?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  toast?: string;
  scroll?: boolean;
};
export function Screen({ children, footer, tab, refreshing, onRefresh, toast, scroll = true }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[s.screen, !footer && !tab && { paddingBottom: 32 + insets.bottom }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.primary} colors={[C.primary]} /> : undefined}
    >{children}</ScrollView>
  ) : <View style={[s.screen, { flex: 1 }]}>{children}</View>;
  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {body}
        {!!footer && <View style={[s.footer, { paddingBottom: tab ? 12 : Math.max(insets.bottom, 12) }]}>{footer}</View>}
      </KeyboardAvoidingView>
      <Toast text={toast ?? ''} />
    </SafeAreaView>
  );
}

/** Tiêu đề màn hình: nút quay lại tròn + tiêu đề + phụ đề. `back`: true = quay lại, chuỗi = về màn cố định. */
export function TopBar({ title, subtitle, back: b, right }: { title: string; subtitle?: string; back?: true | string; right?: ReactNode }) {
  return (
    <View style={{ marginTop: 4, marginBottom: 20 }}>
      <View style={s.row}>
        {!!b && (
          <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" hitSlop={8} style={({ pressed }) => [s.backBtn, pressed && s.pressed]}
            onPress={() => (b === true ? back() : router.replace(b as never))}>
            <Icon name="chevron-back" size={22} />
          </Pressable>
        )}
        <Text style={[s.text, s.h1, { flex: 1 }]} accessibilityRole="header">{title}</Text>
        {right}
      </View>
      {subtitle ? <Muted style={{ marginTop: 6, fontSize: 14.5 }}>{subtitle}</Muted> : null}
    </View>
  );
}

export const IconButton = ({ name, label, onPress, badge }: { name: IconName; label: string; onPress: () => void; badge?: number }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.iconBtn, pressed && s.pressed]}>
    <Icon name={name} size={20} />
    {!!badge && <View style={s.badge}><Text style={s.badgeText}>{badge}</Text></View>}
  </Pressable>
);

/* ---------- Nút ---------- */
type BtnKind = 'primary' | 'soft' | 'ghost' | 'outline' | 'danger';
export function Button({ children, onPress, href, kind = 'primary', disabled, arrow, icon, style, busy }: {
  children: ReactNode; onPress?: () => void; href?: string; kind?: BtnKind; disabled?: boolean; arrow?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>; busy?: boolean;
}) {
  const fg = kind === 'primary' || kind === 'danger' ? C.white : kind === 'outline' ? C.ink : C.primary;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!busy }} disabled={disabled || busy}
      onPress={() => (href ? go(href) : onPress?.())}
      style={({ pressed }) => [s.btn, s[`btn_${kind}`], (disabled || busy) && s.disabled, pressed && s.pressedBtn, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>
        {!!icon && <Icon name={icon} size={18} color={fg} />}
        <Text style={[s.btnText, { color: fg }]} numberOfLines={2}>{children}</Text>
        {!!arrow && <Icon name="arrow-forward" size={18} color={fg} />}
      </>}
    </Pressable>
  );
}
export const LinkText = ({ children, onPress, href, muted, style }: { children: ReactNode; onPress?: () => void; href?: string; muted?: boolean; style?: StyleProp<TextStyle> }) => (
  <Pressable accessibilityRole="link" hitSlop={10} onPress={() => (href ? go(href) : onPress?.())} style={({ pressed }) => [{ minHeight: 40, justifyContent: 'center' }, pressed && s.pressed]}>
    <Text style={[s.text, s.link, muted && { color: C.muted }, style]}>{children}</Text>
  </Pressable>
);
export const FooterRow = ({ children }: { children: ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 10 }}>{Children.toArray(children).map((c, i) => <View key={i} style={{ flex: 1 }}>{c}</View>)}</View>
);

/* ---------- Thẻ & nhãn ---------- */
export function Card({ children, onPress, href, style, selected }: { children: ReactNode; onPress?: () => void; href?: string; style?: StyleProp<ViewStyle>; selected?: boolean }) {
  if (!onPress && !href) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={() => (href ? go(href) : onPress?.())} style={({ pressed }) => [s.card, selected && s.cardSelected, pressed && s.pressedCard, style]}>
      {children}
    </Pressable>
  );
}
export function Hero({ children, onPress, href, style }: { children: ReactNode; onPress?: () => void; href?: string; style?: StyleProp<ViewStyle> }) {
  if (!onPress && !href) return <View style={[s.hero, style]}>{children}</View>;
  return <Pressable accessibilityRole="button" onPress={() => (href ? go(href) : onPress?.())} style={({ pressed }) => [s.hero, pressed && s.pressedCard, style]}>{children}</Pressable>;
}
export const HeroTitle = ({ children, style }: TP) => <Text style={[s.text, s.heroTitle, style]}>{children}</Text>;
export const HeroText = ({ children, style }: TP) => <Text style={[s.text, { color: C.heroText, fontSize: 14.5 }, style]}>{children}</Text>;

type Tone = 'mint' | 'amber' | 'dark' | 'white' | 'blue' | 'danger';
const toneBg: Record<Tone, string> = { mint: C.mint, amber: C.amberBg, dark: C.dark2, white: C.white, blue: C.blueBg, danger: C.dangerBg };
const toneFg: Record<Tone, string> = { mint: C.primary, amber: C.amber, dark: '#DDEFE4', white: C.ink, blue: C.blue, danger: C.danger };
export const Pill = ({ children, tone = 'mint', style }: { children: ReactNode; tone?: Tone; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.pill, { backgroundColor: toneBg[tone] }, tone === 'white' && { borderWidth: 1, borderColor: C.line }, style]}>
    <Text style={[s.pillText, { color: toneFg[tone] }]}>{children}</Text>
  </View>
);

export const Progress = ({ value, light }: { value: number; light?: boolean }) => (
  <View style={[s.progress, light && { backgroundColor: 'rgba(255,255,255,.18)' }]} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}>
    <View style={[s.progressBar, { width: `${Math.max(0, Math.min(100, value))}%` }, light && { backgroundColor: C.leaf }]} />
  </View>
);

export const CheckDot = ({ done, size = 30 }: { done: boolean; size?: number }) => (
  <View style={[s.checkDot, { width: size, height: size, borderRadius: size / 2 }, done && s.checkDotOn]}>
    {!!done && <Icon name="checkmark" size={size * 0.55} color={C.white} />}
  </View>
);

export const Loading = ({ text = 'Đang tải…' }: { text?: string }) => (
  <View style={s.state}><ActivityIndicator color={C.primary} /><Muted>{text}</Muted></View>
);
export const ErrorBox = ({ text, onRetry }: { text: string; onRetry?: () => void }) => (
  <View style={s.errorBox} accessibilityRole="alert">
    <Text style={[s.text, { color: C.danger }]}>{text}</Text>
    {!!onRetry && <LinkText onPress={onRetry}>Thử lại</LinkText>}
  </View>
);
export function Empty({ icon, title, text, action }: { icon?: IconName; title: string; text: string; action?: ReactNode }) {
  return (
    <View style={s.empty}>
      {!!icon && <View style={s.emptyIcon}><Icon name={icon} size={28} color={C.primary} /></View>}
      <Text style={[s.text, s.emptyTitle]}>{title}</Text>
      <Muted style={{ textAlign: 'center', marginBottom: 16 }}>{text}</Muted>
      {!!action && <View style={{ alignSelf: 'stretch' }}>{action}</View>}
    </View>
  );
}
export const Note = ({ children, title, tone = 'mint' }: { children?: ReactNode; title?: string; tone?: 'mint' | 'amber' }) => (
  <View style={[s.note, tone === 'amber' && { backgroundColor: C.amberBg }]}>
    {!!title && <Text style={[s.text, s.bold, { color: tone === 'amber' ? C.amber : C.primary, marginBottom: children ? 4 : 0 }]}>{title}</Text>}
    {typeof children === 'string' ? <Text style={[s.text, { fontSize: 14 }]}>{children}</Text> : children}
  </View>
);

/** Dòng liên kết dạng thẻ có mũi tên. */
export function LinkCard({ href, onPress, title, text, tone = 'white' }: { href?: string; onPress?: () => void; title: string; text?: string; tone?: 'white' | 'mint' | 'dark' | 'amber' }) {
  const bg = { white: C.white, mint: C.mint, dark: C.dark, amber: C.amberBg }[tone];
  const fg = tone === 'dark' ? C.white : C.ink;
  return (
    <Pressable accessibilityRole="link" onPress={() => (href ? go(href) : onPress?.())} style={({ pressed }) => [s.linkCard, { backgroundColor: bg }, tone === 'white' && shadow, pressed && s.pressedCard]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.text, s.bold, { color: fg }]}>{title}</Text>
        {!!text && <Text style={[s.text, { fontSize: 13, marginTop: 3, color: tone === 'dark' ? C.heroText : C.muted }]}>{text}</Text>}
      </View>
      <Icon name="chevron-forward" size={20} color={tone === 'dark' ? C.white : C.primary} />
    </Pressable>
  );
}

/** Dòng cài đặt: nhãn nhỏ + giá trị + mũi tên. */
export const PrefRow = ({ label, value, href, onPress, right }: { label: string; value: string; href?: string; onPress?: () => void; right?: ReactNode }) => (
  <Pressable accessibilityRole="button" onPress={() => (href ? go(href) : onPress?.())} style={({ pressed }) => [s.prefRow, pressed && s.pressedCard]}>
    <View style={{ flex: 1 }}><Muted style={{ fontSize: 12.5 }}>{label}</Muted><B style={{ marginTop: 2 }}>{value}</B></View>
    {right}
    <Icon name="chevron-forward" size={20} color={C.primary} />
  </Pressable>
);

/* ---------- Chip, công tắc, sao, segmented ---------- */
export function Chip({ label, on, onPress, icon }: { label: string; on?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={({ pressed }) => [s.chip, on && s.chipOn, pressed && s.pressed]}>
      {on && !icon && <Icon name="checkmark" size={14} color={C.white} />}
      {!!icon && <Icon name={icon} size={14} color={on ? C.white : C.primary} />}
      <Text style={[s.chipText, on && { color: C.white }]}>{label}</Text>
    </Pressable>
  );
}
export const Chips = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.chips, style]}>{children}</View>;
/** Chip cuộn ngang (bộ lọc trên màn hẹp). */
export const ChipScroll = ({ children }: { children: ReactNode }) => WEB ? <Chips>{children}</Chips> : (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>{children}</ScrollView>
);

export function ChipGroup({ options, value, onChange, multi }: { options: string[]; value: string[]; onChange: (v: string[]) => void; multi?: boolean }) {
  const toggle = (o: string) => onChange(multi ? (value.includes(o) ? value.filter(x => x !== o) : [...value, o]) : value.includes(o) ? [] : [o]);
  return <Chips style={{ marginTop: 8 }}>{options.map(o => <Chip key={o} label={o} on={value.includes(o)} onPress={() => toggle(o)} />)}</Chips>;
}

export const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <Switch accessibilityLabel={label} value={on} onValueChange={onChange} trackColor={{ false: '#C9D6D0', true: C.primary }} thumbColor={C.white} ios_backgroundColor="#C9D6D0" />
);

export function Stars({ value, onChange, label }: { value: number; onChange?: (v: number) => void; label: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2, marginTop: 4 }} accessibilityLabel={`${label}: ${value}/3`}>
      {[1, 2, 3].map(n => {
        const star = <Icon name={n <= value ? 'star' : 'star-outline'} size={onChange ? 18 : 13} color={n <= value ? C.amber : '#B8C7C1'} />;
        return onChange
          ? <Pressable key={n} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${n} sao`} onPress={() => onChange(value === n ? 0 : n)} style={{ padding: 2 }}>{star}</Pressable>
          : <View key={n}>{star}</View>;
      })}
    </View>
  );
}

export function Segmented<V extends string>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={s.segmented} accessibilityRole="tablist">
      {options.map(o => (
        <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }} onPress={() => onChange(o.value)} style={[s.segItem, o.value === value && s.segOn]}>
          <Text style={[s.segText, o.value === value && { color: C.white }]} numberOfLines={2}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Thang 0–100 bước 10 dạng các ô chạm (thay cho thanh trượt — dễ chạm hơn trên điện thoại). */
export function StepScale({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }} accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: value }}>
      {Array.from({ length: 11 }, (_, i) => i * 10).map(v => (
        <Pressable key={v} onPress={() => onChange(v)} hitSlop={4} accessibilityRole="button" accessibilityLabel={`${v}%`}
          style={{ flex: 1, height: 30, borderRadius: 6, backgroundColor: v <= value ? C.primary : C.mint }} />
      ))}
    </View>
  );
}

/* ---------- Trường nhập ---------- */
export function Field({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#94A8A2" {...props}
        onFocus={e => { setFocus(true); props.onFocus?.(e); }} onBlur={e => { setFocus(false); props.onBlur?.(e); }}
        style={[s.input, props.multiline && { minHeight: 100, textAlignVertical: 'top', paddingTop: 14 }, focus && { borderColor: C.primary }, style]} />
      {!!hint && <Muted style={{ fontSize: 12.5, marginTop: 6 }}>{hint}</Muted>}
    </View>
  );
}

/** Ô chọn: chạm để mở bảng chọn từ dưới lên (thay cho <select>). */
export function Select<V extends string | number>({ label, value, options, onChange, placeholder = 'Chưa chọn', hint }: {
  label: string; value: V | null; options: { value: V; label: string }[]; onChange: (v: V) => void; placeholder?: string; hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find(o => o.value === value);
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={s.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? placeholder}`} onPress={() => setOpen(true)} style={({ pressed }) => [s.input, s.between, pressed && s.pressed]}>
        <Text style={[s.text, { fontSize: 16, flex: 1 }, !current && { color: '#94A8A2' }]} numberOfLines={1}>{current?.label ?? placeholder}</Text>
        <Icon name="chevron-down" size={18} color={C.muted} />
      </Pressable>
      {!!hint && <Muted style={{ fontSize: 12.5, marginTop: 6 }}>{hint}</Muted>}
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        <ScrollView style={{ maxHeight: 420 }}>
          {options.map(o => (
            <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ checked: o.value === value }} onPress={() => { onChange(o.value); setOpen(false); }}
              style={({ pressed }) => [s.option, pressed && { backgroundColor: C.mint2 }]}>
              <Text style={[s.text, { fontSize: 16, flex: 1 }, o.value === value && { color: C.primary, fontWeight: '800' }]}>{o.label}</Text>
              {o.value === value && <Icon name="checkmark" size={20} color={C.primary} />}
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={({ pressed }) => [s.row, { minHeight: TOUCH, alignItems: 'center' }, pressed && s.pressed]}>
      <View style={[s.box, checked && { backgroundColor: C.primary, borderColor: C.primary }]}>{!!checked && <Icon name="checkmark" size={16} color={C.white} />}</View>
      <Text style={[s.text, { flex: 1, fontSize: 14.5 }]}>{label}</Text>
    </Pressable>
  );
}

export function Radio({ checked, onPress, label }: { checked: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked }} onPress={onPress} style={({ pressed }) => [s.row, { minHeight: TOUCH }, pressed && s.pressed]}>
      <View style={[s.radio, checked && { borderColor: C.primary }]}>{!!checked && <View style={s.radioDot} />}</View>
      <Text style={[s.text, { fontSize: 15.5 }, checked && s.bold]}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Bảng từ dưới lên & thông báo ngắn ---------- */
export function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={[s.backdrop, WEB && s.backdropWeb]} onPress={onClose} accessibilityLabel="Đóng" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) }, WEB && s.sheetWeb]}>
        <View style={s.grabber} />
        <View style={[s.between, { marginBottom: 12 }]}>
          <Text style={[s.text, s.section, { flex: 1 }]}>{title}</Text>
          <IconButton name="close" label="Đóng" onPress={onClose} />
        </View>
        {children}
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Toast({ text }: { text: string }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(opacity, { toValue: text ? 1 : 0, duration: 180, useNativeDriver: true }).start(); }, [text, opacity]);
  if (!text) return null;
  return (
    <Animated.View pointerEvents="none" style={[s.toast, { opacity }]} accessibilityLiveRegion="polite">
      <Text style={{ color: C.white, fontWeight: '600', fontSize: 14.5 }}>{text}</Text>
    </Animated.View>
  );
}

/** Thông báo ngắn tự ẩn sau ~2,8 giây. */
export function useToast() {
  const [text, setText] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((t: string) => { setText(t); clearTimeout(timer.current); timer.current = setTimeout(() => setText(''), 2800); }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return { text, show };
}

/* ---------- Ô lưới (tile) ---------- */
export const Tile = ({ icon, title, text, href, onPress }: { icon: IconName; title: string; text?: string; href?: string; onPress?: () => void }) => (
  <Pressable accessibilityRole="button" onPress={() => (href ? go(href) : onPress?.())} style={({ pressed }) => [s.tile, pressed && s.pressedCard]}>
    <View style={s.tileIcon}><Icon name={icon} size={21} color={C.primary} /></View>
    <B style={{ marginTop: 12 }}>{title}</B>
    {!!text && <Muted style={{ fontSize: 12.5, marginTop: 2 }}>{text}</Muted>}
  </Pressable>
);
export const Grid = ({ children }: { children: ReactNode }) => <View style={s.grid}>{children}</View>;

/** Bảng so sánh cuộn ngang: cột đầu là tiêu chí. */
export function CompareTable({ head, rows, firstWidth = 112, colWidth = 118 }: { head: ReactNode[]; rows: { label: ReactNode; cells: ReactNode[]; highlight?: boolean }[]; firstWidth?: number; colWidth?: number }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={WEB} style={{ marginTop: 14 }}>
      <View style={[s.table]}>
        <View style={[s.tr, { backgroundColor: C.mint2 }]}>
          <View style={[s.td, { width: firstWidth }]}><Text style={[s.text, s.th]}>Tiêu chí</Text></View>
          {head.map((h, i) => <View key={i} style={[s.td, { width: colWidth }]}>{h}</View>)}
        </View>
        {rows.map((r, i) => (
          <View key={i} style={[s.tr, i % 2 === 1 && { backgroundColor: '#FAFCFB' }, r.highlight && { backgroundColor: C.mint }]}>
            <View style={[s.td, { width: firstWidth }]}>{typeof r.label === 'string' ? <Text style={[s.text, s.th]}>{r.label}</Text> : r.label}</View>
            {r.cells.map((c, j) => <View key={j} style={[s.td, { width: colWidth }]}>{typeof c === 'string' || typeof c === 'number' ? <Text style={[s.text, { fontSize: 13.5 }, r.highlight && s.bold]}>{c}</Text> : c}</View>)}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

/** Danh sách gạch đầu dòng có dấu tích. */
export const Ticks = ({ items }: { items: string[] }) => (
  <View style={{ gap: 10 }}>
    {items.map(t => (
      <View key={t} style={[s.row, { alignItems: 'flex-start' }]}>
        <View style={s.tickDot}><Icon name="checkmark" size={13} color={C.primary} /></View>
        <T style={{ flex: 1, fontSize: 15 }}>{t}</T>
      </View>
    ))}
  </View>
);

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  screen: { padding: 20, paddingTop: 12, paddingBottom: 28, flexGrow: 1 },
  footer: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line, gap: 8 },
  text: { color: C.ink, fontSize: 15, lineHeight: 21 },
  muted: { color: C.muted, fontSize: 14 },
  bold: { fontWeight: '800' },
  h1: { fontSize: 26, lineHeight: 31, fontWeight: '800', letterSpacing: -0.2 },
  h2: { fontSize: 22, lineHeight: 28, fontWeight: '800', marginTop: 6, marginBottom: 18 },
  section: { fontSize: 18.5, lineHeight: 24, fontWeight: '800' },
  hint: { color: C.muted, fontSize: 12.5, textAlign: 'center', marginTop: 12 },
  link: { color: C.primary, fontWeight: '700', fontSize: 14.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  hr: { height: 1, backgroundColor: C.line, marginVertical: 14 },
  pressed: { opacity: 0.6 },
  pressedBtn: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  pressedCard: { opacity: 0.92, transform: [{ scale: 0.995 }] },
  disabled: { opacity: 0.45 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', ...shadow },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', ...shadow },
  badge: { position: 'absolute', top: 4, right: 4, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: C.white, fontSize: 10, fontWeight: '800' },
  btn: { minHeight: 54, borderRadius: R.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  btn_primary: { backgroundColor: C.primary },
  btn_soft: { backgroundColor: C.mint },
  btn_ghost: { backgroundColor: 'transparent', minHeight: 48 },
  btn_outline: { backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  btn_danger: { backgroundColor: C.danger },
  btnText: { fontWeight: '700', fontSize: 16.5, textAlign: 'center', flexShrink: 1 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 18, marginBottom: 12, borderWidth: 1.5, borderColor: 'transparent', ...shadow },
  cardSelected: { borderColor: C.primary },
  hero: { backgroundColor: C.dark, borderRadius: R.xl, padding: 22, overflow: 'hidden', marginBottom: 4 },
  heroTitle: { color: C.white, fontSize: 25, lineHeight: 31, fontWeight: '800', marginTop: 14, marginBottom: 8 },
  pill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  pillText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
  progress: { height: 9, borderRadius: 9, backgroundColor: C.mint, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 9, backgroundColor: C.primary },
  checkDot: { borderWidth: 2, borderColor: '#C9D6D0', backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  checkDotOn: { backgroundColor: C.primary, borderColor: C.primary },
  state: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingVertical: 28 },
  errorBox: { backgroundColor: C.dangerBg, borderRadius: R.md, padding: 14, marginVertical: 10 },
  empty: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 8 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { fontSize: 19, fontWeight: '800', marginBottom: 6, textAlign: 'center' },
  note: { backgroundColor: C.mint, borderRadius: R.md, padding: 14, marginTop: 14 },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: R.lg, padding: 16, marginTop: 12, minHeight: TOUCH + 12 },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.white, borderRadius: R.md, padding: 14, paddingVertical: 12, marginBottom: 8, minHeight: 62, ...shadow },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, backgroundColor: C.white, borderWidth: 1.5, borderColor: C.line },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { color: C.ink, fontWeight: '700', fontSize: 14 },
  segmented: { flexDirection: 'row', backgroundColor: C.mint, borderRadius: R.md, padding: 4, gap: 4 },
  segItem: { flex: 1, minHeight: 44, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  segOn: { backgroundColor: C.primary },
  segText: { color: C.primary, fontWeight: '700', fontSize: 13.5, textAlign: 'center' },
  label: { color: C.ink, fontWeight: '700', fontSize: 14.5, marginBottom: 8 },
  input: { minHeight: 54, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.white, paddingHorizontal: 16, fontSize: 16, color: C.ink, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } as object : {}) },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: '#B8C7C1', alignItems: 'center', justifyContent: 'center' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#B8C7C1', alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: C.primary },
  backdrop: { flex: 1, backgroundColor: 'rgba(10,30,24,.45)' },
  backdropWeb: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  sheetWeb: { position: 'absolute', bottom: 0, alignSelf: 'center', width: '100%', maxWidth: 480 },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 8, maxHeight: '88%' },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#C9D6D0', marginBottom: 10 },
  toast: { position: 'absolute', left: 20, right: 20, bottom: 96, backgroundColor: C.dark, borderRadius: R.md, padding: 14, alignItems: 'center', ...shadow, elevation: 6 },
  tile: { width: '48%', flexGrow: 1, backgroundColor: C.white, borderRadius: R.lg, padding: 16, ...shadow },
  tileIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  table: { backgroundColor: C.white, borderRadius: R.md, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line },
  td: { padding: 10, justifyContent: 'center' },
  th: { fontWeight: '800', fontSize: 13 },
  tickDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center', marginTop: 0 },
});
export const styles = s;

/* ---------- Khóa học gợi ý & chi phí ---------- */
/** Danh sách khóa học cho một kỹ năng: nhãn Miễn phí / Mất phí + học phí tham khảo. */
export function CourseList({ courses }: { courses: Course[] }) {
  if (!courses.length) return null;
  return (
    <View style={{ gap: 8, marginTop: 10 }}>
      {courses.map(c => (
        <Pressable key={c.title} accessibilityRole="link" accessibilityLabel={`${c.title} – ${c.free ? 'miễn phí' : 'mất phí'}: ${COURSE_LINK_LABEL[c.linkKind].replace(/[↗›]/g, '').trim()}`}
          onPress={() => (c.linkKind === 'internal' ? go(c.url) : Linking.openURL(c.url))}
          style={({ pressed }) => [cs.course, pressed && s.pressed]}>
          <View style={[cs.tag, c.free ? cs.tagFree : cs.tagPaid]}><Text style={[cs.tagText, { color: c.free ? C.white : C.amber }]}>{c.free ? 'MIỄN PHÍ' : 'MẤT PHÍ'}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={[s.text, s.bold, { fontSize: 14 }]}>{c.title}</Text>
            <Text style={[s.text, s.muted, { fontSize: 12.5 }]}>{c.provider} • {c.format} • {c.duration}</Text>
            {!!c.note && <Text style={[s.text, s.muted, { fontSize: 12.5 }]}>{c.note}</Text>}
            <Text style={[s.text, s.bold, { fontSize: 12.5, color: C.primary, marginTop: 6 }]}>{COURSE_LINK_LABEL[c.linkKind]}</Text>
          </View>
          <Text style={[s.text, s.bold, { fontSize: 13, color: c.free ? C.primary : C.amber }]}>{c.free ? '0 đ' : `~${feeText(c.feeMin, c.feeMax)}`}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Tổng chi phí ước tính để bù các kỹ năng còn thiếu. */
export function CostSummary({ cost }: { cost?: CostEstimate }) {
  if (!cost || !cost.skills) return null;
  return (
    <View style={cs.summary}>
      <View style={cs.sumIcon}><Ionicons name="wallet-outline" size={20} color={C.amber} /></View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[s.text, s.bold, { fontSize: 15 }]}>Chi phí ước tính để bù {cost.skills} kỹ năng</Text>
        <Text style={[s.text, { fontSize: 13.5 }]}><Text style={{ color: C.primary }}>● </Text>Tiết kiệm nhất: <Text style={s.bold}>{cost.min ? `~${feeText(cost.min)}` : '0 đ'}</Text>{cost.freeSkills ? ` • ${cost.freeSkills}/${cost.skills} kỹ năng có khóa miễn phí` : ''}</Text>
        {cost.max > cost.min && <Text style={[s.text, { fontSize: 13.5 }]}><Text style={{ color: C.amber }}>● </Text>Nếu chọn khóa mất phí: <Text style={s.bold}>tối đa ~{feeText(cost.max)}</Text></Text>}
        <Text style={[s.text, s.muted, { fontSize: 12 }]}>Học phí tham khảo • kiểm tra lại trên trang khóa học trước khi đăng ký.</Text>
      </View>
    </View>
  );
}

const cs = StyleSheet.create({
  course: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 10, borderRadius: R.md, backgroundColor: C.mint2 },
  tag: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, marginTop: 1 },
  tagFree: { backgroundColor: C.primary },
  tagPaid: { backgroundColor: C.amberBg, borderWidth: 1, borderColor: '#F0D2A6' },
  tagText: { fontSize: 10.5, fontWeight: '800' },
  summary: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: 12, marginBottom: 12, padding: 14, borderRadius: R.md, backgroundColor: C.white, borderWidth: 1, borderStyle: 'dashed', borderColor: '#CFE3D8' },
  sumIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.amberBg },
});
