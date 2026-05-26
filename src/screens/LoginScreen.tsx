import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { Field } from '../components/Field';
import { Icon } from '../components/Icon';
import { MessageBox } from '../components/MessageBox';
import { authService } from '../services/authService';
import { colors } from '../theme';
import { AuthResponse, Role } from '../types';

interface Props {
  role: Role;
  onGoBack: () => void;
  onGoToSignup: () => void;
  onLoginSuccess: (auth: AuthResponse) => void;
}

export const LoginScreen = ({ role, onGoBack, onGoToSignup, onLoginSuccess }: Props) => {
  const isManager = role === 'manager' || role === 'admin';
  const [email, setEmail] = useState(isManager ? 'manager@university.edu' : 'student@university.edu');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setLoading(true);
    setError('');

    try {
      const auth = await authService.login({ role, email, password });
      onLoginSuccess(auth);
    } catch (err) {
      setError(authService.getFriendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onGoBack} style={styles.backButton}>
            <Icon name="back" size={28} color={colors.primary} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{isManager ? 'Manager Login' : 'Student Login'}</Text>
          <Text style={styles.subtitle}>Sign in from the local SQLite database. No network server is required.</Text>
        </View>

        <View style={styles.card}>
          <MessageBox message={error} type="error" />
          <Field label="University Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
          <AppButton title="Login" loading={loading} onPress={submit} disabled={!email.trim() || !password} />

          <TouchableOpacity onPress={onGoToSignup} style={styles.linkButton}>
            <Text style={styles.link}>{isManager ? 'Register a new manager account' : 'Create a student account'}</Text>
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
    padding: 24,
    justifyContent: 'center'
  },
  header: {
    marginBottom: 22,
    gap: 7
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4
  },
  backText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '900'
  },
  title: {
    color: colors.primary,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700'
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.45)',
    gap: 15
  },
  linkButton: {
    paddingVertical: 8,
    alignItems: 'center'
  },
  link: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900'
  }
});
