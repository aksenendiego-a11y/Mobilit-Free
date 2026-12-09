import React from 'react';
import { useState } from 'react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<'' | 'invalid_credentials' | 'network'>('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || 'invalid_credentials');
        return;
      }

      // Store session
      localStorage.setItem('session', JSON.stringify(data.session));
      window.location.href = '/admin';
    } catch (err) {
      setError('network');
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: 0 auto, padding: 40, textAlign: 'center' }}>
      <h2>Login - Painel Admin</h2>
      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: 16 }}>
          <label>E-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
          />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label>Senha</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
          />
        </div>
        <button type="submit" style={{ width: '100%', padding: 12, background: '#3B82F6', color: 'white', border: 'none', borderRadius: 4 }}>
          Entrar
        </button>
        {error && <p style={{ color: 'red', marginTop: 16 }}>{error}</p>}
      </form>
    </div>
  );
}