import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

function Home({ user, updateCartCount }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [sortBy, setSortBy] = useState('newest');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    loadProducts();
    fetch('http://localhost:5000/api/categories')
      .then(res => res.json())
      .then(data => setCategories(data));
  }, [searchParams, sortBy]);

  const loadProducts = () => {
    const category = searchParams.get('category') || 'all';
    const search = searchParams.get('search') || '';
    const url = `http://localhost:5000/api/products?category=${category}&search=${search}&sort=${sortBy}`;
    fetch(url)
      .then(res => res.json())
      .then(data => setProducts(data));
  };

  const addToCart = async (productId) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const token = localStorage.getItem('token');
    await fetch('http://localhost:5000/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ productId, quantity: 1 })
    });
    updateCartCount();
    alert('Zum Warenkorb hinzugefügt!');
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
  };

  return (
    <div className="container">
      <div className="deals-banner">
        <h2>🎉 Heute's Angebote</h2>
        <p>Spare bis zu 50% auf ausgewählte Produkte - Nur heute!</p>
      </div>
      
      <div className="main-content">
        <div className="sidebar">
          <div className="filter-section">
            <h3>Sortieren nach</h3>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="newest">Neueste</option>
              <option value="price_asc">Preis aufsteigend</option>
              <option value="price_desc">Preis absteigend</option>
              <option value="rating">Bewertung</option>
            </select>
          </div>
        </div>

        <div>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem'}}>
            <h2>{products.length} Ergebnisse</h2>
          </div>
          <div className="products-grid">
            {products.map(product => (
              <div key={product.id} className="product-card">
                <img 
                  src={product.image ? `http://localhost:5000${product.image}` : 'https://via.placeholder.com/250'} 
                  alt={product.name}
                  className="product-image"
                  onClick={() => navigate(`/product/${product.id}`)}
                />
                <div className="product-info">
                  <h3>{product.name}</h3>
                  <div className="product-rating">
                    <span className="stars">{renderStars(product.avgRating)}</span>
                    <span className="review-count">({product.reviewCount})</span>
                  </div>
                  <div className="product-price">{product.price.toFixed(2)} €</div>
                  {product.price > 29 && <span className="prime-badge">Kostenloser Versand</span>}
                  <p>{product.description?.substring(0, 60)}...</p>
                  {product.stock > 0 ? (
                    <>
                      <p style={{color: product.stock < 5 ? '#c7511f' : '#067d62', fontSize: '0.85rem', margin: '0.5rem 0'}}>
                        {product.stock < 5 ? `Nur noch ${product.stock} auf Lager!` : `Auf Lager (${product.stock})`}
                      </p>
                      <button className="btn btn-small" onClick={() => addToCart(product.id)}>
                        In den Warenkorb
                      </button>
                    </>
                  ) : (
                    <>
                      <p style={{color: '#c7511f', fontSize: '0.85rem', margin: '0.5rem 0', fontWeight: 'bold'}}>Ausverkauft</p>
                      <button className="btn btn-small" disabled style={{opacity: 0.5, cursor: 'not-allowed'}}>
                        Nicht verfügbar
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
