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

type Props = NativeStackScreenProps<RootStackParamList, 'Signup'> & {
  onSignupSuccess: (auth: AuthResponse) => void;
};

export const SignupScreen = ({ route, navigation, onSignupSuccess }: Props) => {
  const { role } = route.params;
  const [fullName, setFullName] = useState('');
  const [universityId, setUniversityId] = useState(role === 'admin' ? 'ADM-' : '');
  const [department, setDepartment] = useState(role === 'admin' ? 'Facilities Management' : '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!fullName.trim() || !universityId.trim() || !department.trim() || !email.trim() || !password) {
      setError('Please fill in all signup fields.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const auth = await api.auth.signup({
        role,
        fullName,
        universityId,
        department,
        email,
        password
      });
      onSignupSuccess(auth);
    } catch (err) {
      setError(api.helpers.getFriendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboard}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{role === 'admin' ? 'Admin Signup' : 'Student Signup'}</Text>
        <Text style={styles.subtitle}>Create your database-backed Classroom Seat Finder account.</Text>

        <View style={styles.card}>
          <MessageBox message={error} type="error" />
          <Field label="Full Name" value={fullName} onChangeText={setFullName} autoCapitalize="words" />
          <Field
            label={role === 'admin' ? 'Staff Code' : 'Student ID'}
            value={universityId}
            onChangeText={setUniversityId}
            autoCapitalize="characters"
          />
          <Field label="Department" value={department} onChangeText={setDepartment} autoCapitalize="words" />
          <Field label="University Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />
          <Field label="Confirm Password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
          <AppButton title="Create Account" loading={loading} onPress={submit} />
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
    padding: spacing.lg
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    marginBottom: spacing.md
  },
  backText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '900'
  },
  title: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
    marginTop: spacing.xs,
    marginBottom: spacing.lg
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md
  }
});
