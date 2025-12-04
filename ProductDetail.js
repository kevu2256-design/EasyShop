import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

function ProductDetail({ user, updateCartCount }) {
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    loadProduct();
  }, [id]);

  const loadProduct = () => {
    fetch(`http://localhost:5000/api/products/${id}`)
      .then(res => res.json())
      .then(data => setProduct(data));
  };

  const addToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const token = localStorage.getItem('token');
    await fetch('http://localhost:5000/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ productId: id, quantity })
    });
    updateCartCount();
    alert('Zum Warenkorb hinzugefügt!');
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    const token = localStorage.getItem('token');
    await fetch('http://localhost:5000/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ productId: id, rating, comment })
    });
    setComment('');
    setRating(5);
    loadProduct();
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
  };

  if (!product) return <div className="container">Lädt...</div>;

  return (
    <div className="container">
      <div className="product-detail">
        <div className="product-detail-content">
          <img 
            src={product.image ? `http://localhost:5000${product.image}` : 'https://via.placeholder.com/400'} 
            alt={product.name}
            className="product-detail-image"
          />
          <div>
            <h2>{product.name}</h2>
            <div className="product-rating">
              <span className="stars" style={{fontSize: '1.5rem'}}>{renderStars(product.avgRating)}</span>
              <span className="review-count" style={{fontSize: '1.1rem'}}>{product.reviewCount} Bewertungen</span>
            </div>
            <div className="product-price">{product.price.toFixed(2)} €</div>
            {product.price > 29 && <span className="prime-badge">Kostenloser Versand</span>}
            <p style={{margin: '1rem 0'}}>{product.description}</p>
            <p><strong>Kategorie:</strong> {product.category}</p>
            <p><strong>Lagerbestand:</strong> {product.stock > 0 ? `${product.stock} verfügbar` : 'Ausverkauft'}</p>
            <div style={{marginTop: '2rem'}}>
              <label>Menge: </label>
              <input 
                type="number" 
                min="1" 
                max={product.stock}
                value={quantity} 
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                style={{width: '80px', marginLeft: '1rem', padding: '0.5rem'}}
              />
            </div>
            <button className="btn btn-prime" style={{marginTop: '1rem'}} onClick={addToCart} disabled={product.stock === 0}>
              {product.stock > 0 ? 'In den Warenkorb' : 'Ausverkauft'}
            </button>
          </div>
        </div>

        <div className="review-form">
          <h3>Bewertung schreiben</h3>
          <form onSubmit={submitReview}>
            <div className="form-group">
              <label>Bewertung</label>
              <select value={rating} onChange={(e) => setRating(parseInt(e.target.value))}>
                <option value="5">5 Sterne - Ausgezeichnet</option>
                <option value="4">4 Sterne - Gut</option>
                <option value="3">3 Sterne - Durchschnittlich</option>
                <option value="2">2 Sterne - Schlecht</option>
                <option value="1">1 Stern - Sehr schlecht</option>
              </select>
            </div>
            <div className="form-group">
              <label>Kommentar</label>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows="4" required />
            </div>
            <button type="submit" className="btn">Bewertung abgeben</button>
          </form>
        </div>

        <div style={{marginTop: '2rem'}}>
          <h3>Kundenbewertungen</h3>
          {product.reviews && product.reviews.length > 0 ? (
            product.reviews.map(review => (
              <div key={review.id} className="review-item">
                <div className="review-header">
                  <strong>{review.username}</strong>
                  <span className="stars">{renderStars(review.rating)}</span>
                </div>
                <p>{review.comment}</p>
                <small>{new Date(review.createdAt).toLocaleDateString('de-DE')}</small>
              </div>
            ))
          ) : (
            <p>Noch keine Bewertungen vorhanden.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;
