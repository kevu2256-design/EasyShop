import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

function Navbar({ user, logout, cartCount, onSearch }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    if (onSearch) onSearch(searchTerm);
    navigate('/');
  };

  return (
    <div className="navbar">
      <div className="navbar-top">
        <h1 onClick={() => navigate('/')}>🛒 EasyShop</h1>
        <form className="search-bar" onSubmit={handleSearch}>
          <input 
            type="text" 
            placeholder="Produkte durchsuchen..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit">🔍</button>
        </form>
        <nav>
          {user ? (
            <>
              <Link to="/cart">
                🛒 Warenkorb
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </Link>
              <Link to="/orders">📦 Bestellungen</Link>
              {user.isAdmin && <Link to="/admin">⚙️ Admin</Link>}
              <button onClick={logout}>Abmelden</button>
            </>
          ) : (
            <>
              <Link to="/login">Anmelden</Link>
              <Link to="/register">Registrieren</Link>
            </>
          )}
        </nav>
      </div>
      <div className="navbar-bottom">
        <div className="category-nav">
          <Link to="/?category=all">Alle</Link>
          <Link to="/?category=Elektronik">Elektronik</Link>
          <Link to="/?category=Mode">Mode</Link>
          <Link to="/?category=Bücher">Bücher</Link>
          <Link to="/?category=Sport">Sport</Link>
          <Link to="/?category=Haushalt">Haushalt</Link>
        </div>
      </div>
    </div>
  );
}

export default Navbar;
