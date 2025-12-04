import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

function Register() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess('Registrierung erfolgreich! Weiterleitung...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Verbindungsfehler');
    }
  };

  return (
    <div className="auth-container">
      <h2>✨ Konto erstellen</h2>
      {error && <div className="error">⚠️ {error}</div>}
      {success && <div className="success">✓ {success}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Benutzername</label>
          <input 
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            placeholder="Benutzername wählen"
            autoComplete="username"
            minLength="3"
            required 
          />
        </div>
        <div className="form-group">
          <label>Passwort</label>
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            placeholder="Sicheres Passwort wählen"
            autoComplete="new-password"
            minLength="6"
            required 
          />
          <small style={{color: '#666', fontSize: '0.85rem'}}>Mindestens 6 Zeichen</small>
        </div>
        <button type="submit" className="btn btn-prime">Konto erstellen</button>
      </form>
      <p style={{marginTop: '1.5rem', textAlign: 'center', color: '#666'}}>
        Bereits ein Konto? <Link to="/login" style={{color: '#007185', textDecoration: 'none', fontWeight: '500'}}>Jetzt anmelden</Link>
      </p>
    </div>
  );
}

export default Register;
