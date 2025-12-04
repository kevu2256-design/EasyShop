import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

function Login({ login }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        login(data.user, data.token);
        navigate('/');
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Verbindungsfehler');
    }
  };

  return (
    <div className="auth-container">
      <h2>🔑 Anmelden</h2>
      {error && <div className="error">⚠️ {error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Benutzername</label>
          <input 
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            placeholder="Benutzername eingeben"
            autoComplete="username"
            required 
          />
        </div>
        <div className="form-group">
          <label>Passwort</label>
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="Passwort eingeben"
            autoComplete="current-password"
            required 
          />
        </div>
        <button type="submit" className="btn btn-prime">Anmelden</button>
      </form>
      <p style={{marginTop: '1.5rem', textAlign: 'center', color: '#666'}}>
        Noch kein Konto? <Link to="/register" style={{color: '#007185', textDecoration: 'none', fontWeight: '500'}}>Jetzt registrieren</Link>
      </p>
    </div>
  );
}

export default Login;
