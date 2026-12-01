import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { LanguageToggle } from '@/components/LanguageToggle';
import { Logo } from '@/components/Logo';
import { AppText, Button, Screen, TextField } from '@/components/ui';
import { passwordSignIn, sendCode, usesPasswordSignIn } from '@/features/auth/sendCode';
import { authErrorKey, isValidEmail, normalizeEmail } from '@/features/auth/validation';
import { spacing } from '@/theme';

export default function SignIn() {
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  // Only the App Store / Google Play reviewers' address signs in with a password
  const [password, setPassword] = useState<string | null>(null);

  const submit = async () => {
    if (!isValidEmail(email)) {
      setError(t('auth.invalidEmail'));
      return;
    }
    setError(null);
    setSending(true);
    const normalized = normalizeEmail(email);
    if (password !== null) {
      const { error: signInError } = await passwordSignIn(normalized, password);
      setSending(false);
      if (signInError) setError(t(authErrorKey(signInError, 'password')));
      // Signed in: the root layout routes to the app
      return;
    }
    if (await usesPasswordSignIn(normalized)) {
      setSending(false);
      setPassword('');
      return;
    }
    const { error: sendError } = await sendCode(normalized, i18n.language);
    setSending(false);
    if (sendError) {
      setError(t(authErrorKey(sendError, 'send')));
      return;
    }
    router.push({ pathname: '/verify', params: { email: normalized } });
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen
        header={
          <View style={styles.header}>
            <Logo size={32} />
            <LanguageToggle />
          </View>
        }
        footer={
          <Button
            label={password === null ? t('auth.sendCode') : t('auth.signIn')}
            onPress={() => void submit()}
            loading={sending}
          />
        }
      >
        <View style={styles.body}>
          <AppText variant="title" accessibilityRole="header">
            {t('auth.signInTitle')}
          </AppText>
          <AppText tone="secondary">{t('auth.signInBody')}</AppText>
          <TextField
            label={t('auth.emailLabel')}
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setError(null);
              setPassword(null);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
            returnKeyType="send"
            onSubmitEditing={() => void submit()}
          />
          {password !== null ? (
            <TextField
              label={t('auth.passwordLabel')}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              autoFocus
              onSubmitEditing={() => void submit()}
            />
          ) : null}
          {error ? (
            <AppText tone="danger" accessibilityRole="text">
              {error}
            </AppText>
          ) : null}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  body: { paddingTop: spacing.xxl, gap: spacing.lg },
});
