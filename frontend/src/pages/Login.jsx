import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, register } from '../api/auth';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [role, setRole] = useState('USER');
  const [workerType, setWorkerType] = useState('REPAIRER');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const data = await login(email, password);
        localStorage.setItem('reloop_user', JSON.stringify({
          id: data.id,
          email: data.email,
          role: data.role,
          token: data.token
        }));
        
        if (data.role === 'WORKER') {
          navigate('/worker');
        } else {
          navigate('/');
        }
      } else {
        const body = {
          email,
          password,
          role,
          name,
          phone,
          address,
          workerType: role === 'WORKER' ? workerType : undefined
        };
        await register(body);
        setSuccessMsg('Account registered successfully! You can now log in.');
        setMode('login');
        setPassword('');
      }
    } catch (err) {
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="brand-header">
          <div className="brand-logo">♻️</div>
          <h1>Reloop Plus</h1>
        </div>
        <p className="tagline">Give your unused or broken items a second life.</p>
        
        {successMsg && <p className="success-banner" style={{ color: 'var(--color-primary-light)', backgroundColor: 'var(--color-surface-alt)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.875rem' }}>{successMsg}</p>}
        {error && <p className="error" style={{ color: 'var(--color-danger)', backgroundColor: 'rgba(158, 42, 43, 0.1)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</p>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {mode === 'register' && (
            <>
              <input
                type="text"
                placeholder="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <input
                type="text"
                placeholder="Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              <div className="role-select">
                <label style={{ fontSize: '0.875rem', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Register as</label>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="USER">Standard User</option>
                  <option value="WORKER">Circular Service Worker (Repairer / Recycler)</option>
                </select>
              </div>
              {role === 'WORKER' && (
                <div className="worker-type-select">
                  <label style={{ fontSize: '0.875rem', display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Specialization Type</label>
                  <select value={workerType} onChange={(e) => setWorkerType(e.target.value)}>
                    <option value="REPAIRER">Specialized Repairer</option>
                    <option value="RECYCLER">Responsible Recycler</option>
                  </select>
                </div>
              )}
            </>
          )}
          <button type="submit" disabled={loading} style={{ background: 'var(--color-primary)', color: 'var(--color-surface)', fontSize: '1rem', padding: '0.75rem', border: 'none', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontWeight: '600', width: '100%', marginTop: '0.5rem' }}>
            {loading ? 'Processing…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
        <button
          type="button"
          className="toggle-mode"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
            setSuccessMsg('');
          }}
          style={{ width: '100%', textAlign: 'center', marginTop: '1rem', background: 'none', border: 'none', color: 'var(--color-primary-light)', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.875rem' }}
        >
          {mode === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
        </button>
      </div>
    </div>
  );
}
