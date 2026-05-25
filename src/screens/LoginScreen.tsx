import React, { useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { Field } from '../components/Field';
import { MessageBox } from '../components/MessageBox';
import { api } from '../services/api';
import { colors, radii, spacing } from '../theme';
import { AuthResponse, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'> & {
  onLoginSuccess: (auth: AuthResponse) => void;
};

export const LoginScreen = ({ route, navigation, onLoginSuccess }: Props) => {
  const { role } = route.params;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setLoading(true);
    setError('');

    try {
      const auth = await api.auth.login({ role, email, password });
      onLoginSuccess(auth);
    } catch (err) {
      setError(api.helpers.getFriendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{role === 'admin' ? 'Admin Login' : 'Student Login'}</Text>
          <Text style={styles.subtitle}>Sign in with your university credentials.</Text>
        </View>

        <View style={styles.card}>
          <MessageBox message={error} type="error" />
          <Field label="University Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
          <AppButton title="Login" loading={loading} onPress={submit} disabled={!email.trim() || !password} />

          <TouchableOpacity onPress={() => navigation.navigate('Signup', { role })} style={styles.linkButton}>
            <Text style={styles.link}>
              {role === 'admin' ? 'Register a new admin account' : 'Create a student account'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  keyboard: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center'
  },
  header: {
    marginBottom: spacing.lg,
    gap: spacing.xs
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs
  },
  backText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '900'
  },
  title: {
    color: colors.primary,
    fontSize: 30,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700'
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md
  },
  linkButton: {
    paddingVertical: spacing.sm,
    alignItems: 'center'
  },
  link: {
    color: colors.primary,
    fontWeight: '900'
  }
});
