import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, register } from '../api/auth';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
      {/* Split Left: Branding and Concept Info */}
      <div className="login-branding-panel">
        <h2>Give Every Product Another Life.</h2>
        <p>
          ReLoop+ leverages AI-driven intelligence to analyze unused or broken household goods, helping you find the most sustainable next step: Resell, Repair, or Recycle.
        </p>
        <div style={{ marginTop: '3rem', borderLeft: '3px solid var(--color-accent)', paddingLeft: '1.5rem', opacity: '0.85' }}>
          <p style={{ fontStyle: 'italic', fontSize: '1rem', marginBottom: '0.5rem' }}>
            "Don't throw it away. Let AI help you decide what comes next."
          </p>
          <span style={{ fontSize: '0.85rem', fontWeight: '600' }}>— The ReLoop+ Team</span>
        </div>
      </div>

      {/* Split Right: Card Forms */}
      <div className="login-form-panel">
        <div className="login-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '2rem' }}>♻️</span>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: '800', color: 'var(--color-primary)' }}>RELOOP+</span>
          </div>
          <h1>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h1>
          <p className="tagline">
            {mode === 'login' 
              ? 'Access your circular economy dashboard and track requests.' 
              : 'Join the circular movement and give items a second life.'}
          </p>
          
          {successMsg && (
            <div className="status-badge status-completed" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.25rem', borderRadius: 'var(--radius-md)', textTransform: 'none', letterSpacing: 'normal' }}>
              {successMsg}
            </div>
          )}
          {error && (
            <div className="status-badge status-rejected" style={{ display: 'block', padding: '0.75rem', marginBottom: '1.25rem', borderRadius: 'var(--radius-md)', textTransform: 'none', letterSpacing: 'normal' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="login-input-group">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="login-input-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="e.g. name@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="login-input-group">
              <label>Password</label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="login-input-group">
                  <label>Phone Number (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. +91 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="login-input-group">
                  <label>Collection / Business Address (Optional)</label>
                  <input
                    type="text"
                    placeholder="Street, City, Zip Code"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                {/* Card role selectors */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '0.5rem', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>Select Role</label>
                  <div className="role-cards-grid">
                    <div 
                      className={`role-card-btn ${role === 'USER' ? 'active' : ''}`}
                      onClick={() => setRole('USER')}
                    >
                      <span>👤</span>
                      <div className="role-card-title">Standard User</div>
                    </div>
                    <div 
                      className={`role-card-btn ${role === 'WORKER' ? 'active' : ''}`}
                      onClick={() => setRole('WORKER')}
                    >
                      <span>👷</span>
                      <div className="role-card-title">Service Worker</div>
                    </div>
                  </div>
                </div>

                {/* Sub role selector for workers */}
                {role === 'WORKER' && (
                  <div className="login-input-group" style={{ animation: 'fadeIn 0.2s ease' }}>
                    <label>Specialization / Center Type</label>
                    <select value={workerType} onChange={(e) => setWorkerType(e.target.value)}>
                      <option value="REPAIRER">🔧 Specialized Repair Technician</option>
                      <option value="RECYCLER">♻️ Certified Recycling Center</option>
                    </select>
                  </div>
                )}
              </>
            )}

            <button 
              type="submit" 
              disabled={loading} 
              className="btn-lg btn-primary"
              style={{ width: '100%', marginTop: '0.75rem', justifyContent: 'center' }}
            >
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
            style={{ width: '100%', textAlign: 'center', marginTop: '1.25rem', background: 'none', border: 'none', color: 'var(--color-primary-light)', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.875rem', fontWeight: '500' }}
          >
            {mode === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
}
