import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ApiError } from '../src/api/client';
import LoginScreen from '../src/features/auth/LoginScreen';
import { signIn } from '../src/features/auth/session';
import { useAuthStore } from '../src/stores/authStore';

export default function LoginRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const submitting = useRef(false);

  const submit = async () => {
    if (submitting.current || !email.trim() || !password) return;
    submitting.current = true;
    setPending(true);
    setError(undefined);
    try {
      await signIn(email, password);
      if (useAuthStore.getState().account) router.replace('/');
      else setError(t('auth.signInFailed'));
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        setError(t('auth.invalidCredentials'));
      } else if (reason instanceof ApiError && reason.detail) {
        setError(reason.detail);
      } else {
        setError(t('auth.signInFailed'));
      }
    } finally {
      submitting.current = false;
      setPending(false);
    }
  };

  return (
    <LoginScreen
      email={email}
      password={password}
      pending={pending}
      error={error}
      onEmailChange={(value) => { setEmail(value); setError(undefined); }}
      onPasswordChange={(value) => { setPassword(value); setError(undefined); }}
      onSubmit={submit}
    />
  );
}
