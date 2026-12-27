import { useState, FormEvent } from 'react';
import { Capacitor } from '@capacitor/core';
import { CircleAlert, Wifi } from 'lucide-react';
import Logo from './Logo';
import { signIn, signUp } from '../lib/firestoreHelpers';
import { 
  getAuthErrorMessage, 
  isValidEmail, 
  isValidUsername, 
  isValidPassword, 
  isValidDisplayName,
  sanitizeInput,
  logError 
} from '../lib/errorHandling';

interface AuthFormProps {
  onAuthSuccess: () => void;
}

export default function AuthForm({ onAuthSuccess }: AuthFormProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Clear errors when switching between login/signup
  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setFieldErrors({});
  };

  // Validate individual fields on blur
  const validateField = (field: string, value: string) => {
    const newFieldErrors = { ...fieldErrors };

    switch (field) {
      case 'username': {
        const usernameValidation = isValidUsername(value);
        if (!usernameValidation.valid && value.length > 0) {
          newFieldErrors.username = usernameValidation.message || '';
        } else {
          delete newFieldErrors.username;
        }
        break;
      }

      case 'email':
        if (!isValidEmail(value) && value.length > 0) {
          newFieldErrors.email = 'Please enter a valid email address.';
        } else {
          delete newFieldErrors.email;
        }
        break;

      case 'password': {
        const passwordValidation = isValidPassword(value);
        if (!passwordValidation.valid && value.length > 0) {
          newFieldErrors.password = passwordValidation.message || '';
        } else {
          delete newFieldErrors.password;
        }
        break;
      }

      case 'displayName': {
        const displayNameValidation = isValidDisplayName(value);
        if (!displayNameValidation.valid && value.length > 0) {
          newFieldErrors.displayName = displayNameValidation.message || '';
        } else {
          delete newFieldErrors.displayName;
        }
        break;
      }
    }

    setFieldErrors(newFieldErrors);
  };

  // Validate all fields before submission
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!isLogin) {
      // Sign up validations
      const displayNameValidation = isValidDisplayName(displayName);
      if (!displayNameValidation.valid) {
        errors.displayName = displayNameValidation.message || '';
      }

      const usernameValidation = isValidUsername(username);
      if (!usernameValidation.valid) {
        errors.username = usernameValidation.message || '';
      }

      if (!isValidEmail(email)) {
        errors.email = 'Please enter a valid email address.';
      }
    } else {
      // Login validations
      if (!username.trim()) {
        errors.username = 'Username is required.';
      }
    }

    const passwordValidation = isValidPassword(password);
    if (!passwordValidation.valid) {
      errors.password = passwordValidation.message || '';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate form
    if (!validateForm()) {
      setError('Please fix the errors above before continuing.');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        await signIn(sanitizeInput(username), password);
      } else {
        await signUp(
          sanitizeInput(username),
          sanitizeInput(email),
          password,
          sanitizeInput(displayName)
        );
      }
      onAuthSuccess();
    } catch (err: any) {
      logError(isLogin ? 'Sign In' : 'Sign Up', err);
      const userMessage = getAuthErrorMessage(err);
      setError(userMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center px-5 py-10" style={{ paddingTop: 'calc(var(--safe-top) + 24px)' }}>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Logo className="mx-auto mb-4 h-24 w-24" />
          <h1 className="text-[44px] font-extrabold leading-none tracking-[-0.05em]">SwipeMatch</h1>
          <p className="mt-3 text-[17px] text-gray-500">Swipe, match, experience together</p>
        </div>

        {/* Toggle between Login/Signup */}
        <div className="mb-5 flex rounded-full bg-gray-200/70 p-1">
          {[true, false].map((login) => (
            <button
              key={String(login)}
              type="button"
              onClick={() => login !== isLogin && toggleMode()}
              aria-pressed={login === isLogin}
              className={`h-10 flex-1 rounded-full text-[15px] font-semibold transition-all ${
                login === isLogin ? 'bg-white text-ink shadow-card' : 'text-gray-500'
              }`}
            >
              {login ? 'Log in' : 'Sign up'}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-3 sm:mb-4 p-2.5 sm:p-3 bg-coral-50 text-coral-700 rounded-2xl text-xs sm:text-sm flex items-start">
            <CircleAlert size={18} className="mr-2 shrink-0" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          {!isLogin && (
            <>
              <div>
                <label className="mb-1.5 block text-[14px] font-medium text-gray-600">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  onBlur={(e) => validateField('displayName', e.target.value)}
                  className={`input-field ${
                    fieldErrors.displayName ? 'border-red-400 focus:ring-red-500' : ''
                  }`}
                  placeholder="Your name"
                  required={!isLogin}
                  disabled={loading}
                />
                {fieldErrors.displayName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.displayName}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[14px] font-medium text-gray-600">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  onBlur={(e) => validateField('username', e.target.value)}
                  className={`input-field ${
                    fieldErrors.username ? 'border-red-400 focus:ring-red-500' : ''
                  }`}
                  placeholder="username"
                  required={!isLogin}
                  disabled={loading}
                  autoComplete="username"
                />
                {fieldErrors.username && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.username}</p>
                )}
                {!fieldErrors.username && !isLogin && username.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    ✓ Username looks good
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[14px] font-medium text-gray-600">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={(e) => validateField('email', e.target.value)}
                  className={`input-field ${
                    fieldErrors.email ? 'border-red-400 focus:ring-red-500' : ''
                  }`}
                  placeholder="you@example.com"
                  required={!isLogin}
                  disabled={loading}
                  autoComplete="email"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                )}
              </div>
            </>
          )}

          {isLogin && (
            <div>
              <label className="mb-1.5 block text-[14px] font-medium text-gray-600">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onBlur={(e) => validateField('username', e.target.value)}
                className={`input-field ${
                  fieldErrors.username ? 'border-red-400 focus:ring-red-500' : ''
                }`}
                placeholder="username"
                required
                disabled={loading}
                autoComplete="username"
              />
              {fieldErrors.username && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.username}</p>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[14px] font-medium text-gray-600">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={(e) => validateField('password', e.target.value)}
              className={`input-field ${
                fieldErrors.password ? 'border-red-400 focus:ring-red-500' : ''
              }`}
              placeholder="••••••••"
              required
              minLength={6}
              disabled={loading}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            )}
            {!isLogin && !fieldErrors.password && password.length > 0 && password.length >= 6 && (
              <p className="mt-1 text-xs text-gray-500">
                ✓ Password is strong enough
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || Object.keys(fieldErrors).length > 0}
            className="btn-primary mt-2 h-[52px] w-full disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {isLogin ? 'Signing in...' : 'Creating account...'}
              </span>
            ) : (
              isLogin ? 'Log in' : 'Create account'
            )}
          </button>
        </form>

        {Capacitor.isNativePlatform() && (
          <a href="#wifi" className="btn-secondary mt-3 h-[52px] w-full">
            <Wifi size={19} strokeWidth={2.4} /> Swipe over Wi-Fi, no account
          </a>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-gray-500 mt-4 sm:mt-6">
          By continuing, you agree to discover and match on things you love with your friends
        </p>
      </div>
    </div>
  );
}
