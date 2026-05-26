import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  onSignupSuccess: (auth: AuthResponse) => void;
}

export const SignupScreen = ({ role, onGoBack, onSignupSuccess }: Props) => {
  const isManager = role === 'manager' || role === 'admin';
  const [fullName, setFullName] = useState('');
  const [universityId, setUniversityId] = useState(isManager ? 'ADM-' : '');
  const [department, setDepartment] = useState(isManager ? 'Facilities Management' : '');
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
      const auth = await authService.signup({
        role,
        fullName,
        universityId,
        department,
        email,
        password
      });
      onSignupSuccess(auth);
    } catch (err) {
      setError(authService.getFriendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboard}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <TouchableOpacity onPress={onGoBack} style={styles.backButton}>
            <Icon name="back" size={28} color={colors.primary} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{isManager ? 'Manager Signup' : 'Student Signup'}</Text>
          <Text style={styles.subtitle}>Create a local Classroom Finder account on this device.</Text>

          <View style={styles.card}>
            <MessageBox message={error} type="error" />
            <Field label="Full Name" value={fullName} onChangeText={setFullName} autoCapitalize="words" />
            <Field
              label={isManager ? 'Staff Code' : 'Student ID'}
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
        </ScrollView>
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
    flex: 1
  },
  content: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 46
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 14
  },
  backText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '900'
  },
  title: {
    color: colors.primary,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 5,
    marginBottom: 20
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.45)',
    gap: 15
  }
});
