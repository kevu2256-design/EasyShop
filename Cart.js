import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Cart({ updateCartCount }) {
  const [items, setItems] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/cart', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    setItems(data);
  };

  const updateQuantity = async (id, quantity, maxStock) => {
    if (quantity < 1) return;
    if (quantity > maxStock) {
      alert(`⚠️ Nur noch ${maxStock} auf Lager!`);
      return;
    }
    const token = localStorage.getItem('token');
    await fetch(`http://localhost:5000/api/cart/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ quantity })
    });
    loadCart();
    updateCartCount();
  };

  const removeItem = async (id) => {
    const token = localStorage.getItem('token');
    await fetch(`http://localhost:5000/api/cart/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    loadCart();
    updateCartCount();
  };

  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shipping = total > 29 ? 0 : 4.99;
  const finalTotal = total + shipping;

  return (
    <div className="container">
      <div className="cart-items">
        <h2>Warenkorb</h2>
        {items.length === 0 ? (
          <p>Ihr Warenkorb ist leer</p>
        ) : (
          <>
            {items.map(item => (
              <div key={item.id} className="cart-item">
                <img src={item.image ? `http://localhost:5000${item.image}` : 'https://via.placeholder.com/80'} alt={item.name} />
                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p>{item.price.toFixed(2)} €</p>
                  {item.stock < item.quantity && (
                    <p style={{color: '#c7511f', fontSize: '0.85rem', marginTop: '0.25rem'}}>
                      ⚠️ Nur noch {item.stock} verfügbar!
                    </p>
                  )}
                  {item.stock > 0 && item.stock < 5 && item.stock >= item.quantity && (
                    <p style={{color: '#ff9900', fontSize: '0.85rem', marginTop: '0.25rem'}}>
                      Nur noch {item.stock} auf Lager
                    </p>
                  )}
                </div>
                <div className="cart-item-actions">
                  <input 
                    type="number" 
                    value={item.quantity} 
                    onChange={(e) => updateQuantity(item.id, parseInt(e.target.value), item.stock)}
                    min="1"
                    max={item.stock}
                  />
                  <button className="btn btn-danger btn-small" onClick={() => removeItem(item.id)}>
                    Entfernen
                  </button>
                </div>
              </div>
            ))}
            <div className="cart-summary">
              <div className="summary-row">
                <span>Zwischensumme:</span>
                <span>{total.toFixed(2)} €</span>
              </div>
              <div className="summary-row">
                <span>Versand:</span>
                <span>{shipping === 0 ? 'GRATIS' : shipping.toFixed(2) + ' €'}</span>
              </div>
              {shipping === 0 && <p style={{color: '#067d62', fontSize: '0.9rem'}}>✓ Kostenloser Versand ab 29€</p>}
              <div className="summary-row summary-total">
                <span>Gesamt:</span>
                <span>{finalTotal.toFixed(2)} €</span>
              </div>
              <button className="btn btn-prime" onClick={() => navigate('/checkout')}>Zur Kasse gehen</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Cart;
