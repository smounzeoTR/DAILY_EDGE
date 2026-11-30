// Shared UI building blocks (buttons, text, cards, chips, fields).
import { createContext, useContext, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, sizes, spacing, typography, useTheme } from '@/theme';

type Variant = keyof typeof typography;

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  children,
  ...rest
}: {
  variant?: Variant;
  tone?: 'primary' | 'secondary' | 'body' | 'link' | 'danger' | 'onPrimary';
  style?: TextStyle | TextStyle[];
  children: ReactNode;
  accessibilityRole?: 'header' | 'text' | 'link';
  accessibilityLabel?: string;
  numberOfLines?: number;
}) {
  const { colors } = useTheme();
  const color = {
    primary: colors.text,
    secondary: colors.textSecondary,
    body: colors.textBody,
    link: colors.link,
    danger: colors.danger,
    onPrimary: colors.onPrimary,
  }[tone];
  return (
    <Text style={[typography[variant], { color }, style]} {...rest}>
      {children}
    </Text>
  );
}

// Room kept under a focused field above the keyboard: its action button (56) and margins
const KEYBOARD_ROOM = 120;

// Lets a field near the bottom of a scrolling screen keep itself in view while typing
type ScreenScroll = { scrollToEnd: (animated?: boolean) => void };
const ScreenScrollContext = createContext<ScreenScroll | null>(null);
export const useScreenScroll = () => useContext(ScreenScrollContext);

export function Screen({
  children,
  scroll = false,
  footer,
  header,
  scrollRef,
}: {
  children: ReactNode;
  scroll?: boolean;
  footer?: ReactNode;
  header?: ReactNode;
  // Lets a screen scroll to one of its sections (Today's journey and guided tour)
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}) {
  const { colors } = useTheme();
  const inner = useRef<ComponentRef<typeof ScrollView> | null>(null);
  // The caller's ref (Today's sections) points to the same scroll view
  useImperativeHandle(scrollRef, () => inner.current as ComponentRef<typeof ScrollView>, []);
  const offset = useRef(0);
  // When the keyboard shows, the focused field and the button right under it (save, done)
  // must stay visible: scroll by what the keyboard covers
  useEffect(() => {
    if (!scroll) return;
    const sub = Keyboard.addListener('keyboardDidShow', (event) => {
      const input = TextInput.State.currentlyFocusedInput();
      if (!input || !inner.current) return;
      input.measureInWindow((_x, y, _width, height) => {
        const covered = y + height + KEYBOARD_ROOM - event.endCoordinates.screenY;
        if (covered > 0) {
          inner.current?.scrollTo({ y: offset.current + covered, animated: true });
        }
      });
    });
    return () => sub.remove();
  }, [scroll]);
  const scrollApi = useMemo<ScreenScroll>(
    () => ({ scrollToEnd: (animated = true) => inner.current?.scrollToEnd({ animated }) }),
    [],
  );
  const body = scroll ? (
    <ScrollView
      ref={inner}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      onScroll={(e) => {
        offset.current = e.nativeEvent.contentOffset.y;
      }}
      scrollEventThrottle={32}
      // Scrolling closes the keyboard (multi-line fields have no "done" key)
      keyboardDismissMode="on-drag"
      // iOS: keeps the focused field above the keyboard (e.g. notes at the bottom of a sheet)
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}
    >
      <ScreenScrollContext.Provider value={scrollApi}>{children}</ScreenScrollContext.Provider>
    </ScrollView>
  ) : (
    <View style={styles.content}>{children}</View>
  );
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      {header ? <View style={styles.header}>{header}</View> : null}
      {body}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: {
  label: string;
  // Spoken label when the visible one is ambiguous (e.g. several "Done" buttons)
  accessibilityLabel?: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
        },
        variant === 'secondary' && {
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
        },
        variant === 'ghost' && styles.ghost,
        inactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onPrimary : colors.primary} />
      ) : (
        <AppText
          variant="bodyStrong"
          tone={variant === 'primary' ? 'onPrimary' : variant === 'ghost' ? 'secondary' : 'primary'}
          style={styles.buttonLabel}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }, style]}
    >
      {children}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? colors.primary : colors.border,
          backgroundColor: selected ? colors.primarySoft : colors.card,
        },
        disabled && !selected && styles.disabled,
      ]}
    >
      <AppText variant="bodyStrong">{label}</AppText>
    </Pressable>
  );
}

export function TextField({
  label,
  style,
  ...props
}: TextInputProps & { label?: string; style?: TextStyle }) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      {label ? (
        <AppText variant="caption" tone="secondary">
          {label}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textSecondary}
        style={[
          typography.body,
          styles.input,
          { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
          style,
        ]}
        {...props}
      />
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      style={[styles.progressTrack, { backgroundColor: colors.border }]}
    >
      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.md },
  content: { flex: 1, paddingHorizontal: spacing.xl },
  scrollContent: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.lg },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg, gap: spacing.sm },
  // Minimum height: long labels wrap instead of being clipped
  button: {
    minHeight: sizes.buttonHeight,
    paddingVertical: spacing.sm,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  buttonLabel: { textAlign: 'center' },
  ghost: { minHeight: 44, backgroundColor: 'transparent' },
  disabled: { opacity: 0.45 },
  card: { borderRadius: radius.card, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  chip: {
    minHeight: 48,
    borderRadius: radius.badge,
    borderWidth: 1.5,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    justifyContent: 'center',
  },
  field: { gap: spacing.xs },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: radius.badge,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
});
