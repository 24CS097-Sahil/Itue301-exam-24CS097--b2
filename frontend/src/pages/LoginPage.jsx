import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return (
      <div className="card">
        <h2>Already Signed In</h2>
        <p>You are signed in as role: <strong>{role}</strong>.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate(role === 'agent' ? '/agent' : '/my-parcels')}
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint = isRegister ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const payload = isRegister
        ? { name, email, password, phone }
        : { email, password };

      const res = await api.post(endpoint, payload);
      const { customer, token: jwtToken } = res.data;
      login(customer, jwtToken);

      if (customer.role === 'agent') {
        navigate('/agent');
      } else {
        navigate('/my-parcels');
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Authentication failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card card-accent" style={{ maxWidth: '460px', margin: '0 auto' }}>
      <h2 className="page-title" style={{ marginBottom: '0.25rem' }}>
        {isRegister ? 'Create SwiftParcel Account' : 'SwiftParcel Login'}
      </h2>
      <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
        {isRegister
          ? 'Register as a customer to book and track parcels.'
          : 'Sign in with your customer or delivery agent credentials.'}
      </p>

      {error && (
        <div className="alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      <form className="form-grid" onSubmit={handleSubmit}>
        {isRegister && (
          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Enter your name"
            />
          </div>
        )}

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Minimum 6 characters"
          />
        </div>

        {isRegister && (
          <div className="form-group">
            <label htmlFor="phone">Phone</label>
            <input
              id="phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
            />
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? 'Please wait...'
            : isRegister
            ? 'Register'
            : 'Login'}
        </button>
      </form>

      <div style={{ marginTop: '1rem', fontSize: '0.9rem' }}>
        {isRegister ? 'Already have an account? ' : "Don't have an account? "}
        <button
          type="button"
          onClick={() => {
            setIsRegister((prev) => !prev);
            setError('');
          }}
          style={{
            background: 'none',
            border: 'none',
            color: '#2563eb',
            cursor: 'pointer',
            fontWeight: 600,
            padding: 0,
          }}
        >
          {isRegister ? 'Login here' : 'Register here'}
        </button>
      </div>
    </div>
  );
}

export default LoginPage;
