import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Checkout() {
  const [cartItems, setCartItems] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const token = localStorage.getItem('token');
    const [cart, addr, pay] = await Promise.all([
      fetch('http://localhost:5000/api/cart', { headers: { Authorization: `Bearer ${token}` }}).then(r => r.json()),
      fetch('http://localhost:5000/api/addresses', { headers: { Authorization: `Bearer ${token}` }}).then(r => r.json()),
      fetch('http://localhost:5000/api/payment-methods', { headers: { Authorization: `Bearer ${token}` }}).then(r => r.json())
    ]);
    setCartItems(cart);
    setAddresses(addr);
    setPaymentMethods(pay);
    setSelectedAddress(addr.find(a => a.isDefault)?.id || addr[0]?.id);
    setSelectedPayment(pay.find(p => p.isDefault)?.id || pay[0]?.id);
  };

  const addAddress = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const formData = new FormData(e.target);
    await fetch('http://localhost:5000/api/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(Object.fromEntries(formData))
    });
    setShowAddressForm(false);
    loadData();
  };

  const addPayment = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const formData = new FormData(e.target);
    await fetch('http://localhost:5000/api/payment-methods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(Object.fromEntries(formData))
    });
    setShowPaymentForm(false);
    loadData();
  };

  const placeOrder = async () => {
    if (!selectedAddress || !selectedPayment) {
      alert('Bitte wähle eine Adresse und Zahlungsmethode!');
      return;
    }
    const token = localStorage.getItem('token');
    const res = await fetch('http://localhost:5000/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ addressId: selectedAddress, paymentMethodId: selectedPayment })
    });
    const data = await res.json();
    if (res.ok) {
      alert('✅ Bestellung erfolgreich aufgegeben!');
      navigate('/orders');
    } else {
      alert('⚠️ ' + (data.error || 'Fehler bei der Bestellung'));
    }
  };

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shipping = subtotal > 29 ? 0 : 4.99;
  const total = subtotal + shipping;

  return (
    <div className="checkout-container">
      <div>
        <div className="checkout-section">
          <h3>1. Lieferadresse</h3>
          {addresses.map(addr => (
            <div key={addr.id} className={`address-card ${selectedAddress === addr.id ? 'selected' : ''}`} onClick={() => setSelectedAddress(addr.id)}>
              <strong>{addr.name}</strong>
              <p>{addr.street}, {addr.zip} {addr.city}</p>
              <p>{addr.country}</p>
            </div>
          ))}
          <button className="btn btn-small" onClick={() => setShowAddressForm(!showAddressForm)}>+ Neue Adresse</button>
          {showAddressForm && (
            <form onSubmit={addAddress} className="checkout-form-inline">
              <input name="name" placeholder="Name" required />
              <input name="street" placeholder="Straße" required />
              <input name="city" placeholder="Stadt" required />
              <input name="zip" placeholder="PLZ" required />
              <input name="country" placeholder="Land" defaultValue="Deutschland" required />
              <button type="submit" className="btn">Speichern</button>
            </form>
          )}
        </div>

        <div className="checkout-section">
          <h3>2. Zahlungsmethode</h3>
          {paymentMethods.map(pay => (
            <div key={pay.id} className={`payment-card ${selectedPayment === pay.id ? 'selected' : ''}`} onClick={() => setSelectedPayment(pay.id)}>
              <strong>{pay.type}</strong>
              <p>{pay.cardHolder}</p>
              <p>**** **** **** {pay.cardNumber.slice(-4)}</p>
            </div>
          ))}
          <button className="btn btn-small" onClick={() => setShowPaymentForm(!showPaymentForm)}>+ Neue Zahlungsmethode</button>
          {showPaymentForm && (
            <form onSubmit={addPayment} className="checkout-form-inline">
              <select name="type" required>
                <option value="Kreditkarte">Kreditkarte</option>
                <option value="Debitkarte">Debitkarte</option>
                <option value="PayPal">PayPal</option>
              </select>
              <input name="cardNumber" placeholder="Kartennummer" maxLength="16" required />
              <input name="cardHolder" placeholder="Karteninhaber" required />
              <input name="expiryDate" placeholder="MM/JJ" maxLength="5" required />
              <button type="submit" className="btn">Speichern</button>
            </form>
          )}
        </div>
      </div>

      <div className="order-summary">
        <h3>Bestellübersicht</h3>
        <div className="summary-row">
          <span>Artikel ({cartItems.length}):</span>
          <span>{subtotal.toFixed(2)} €</span>
        </div>
        <div className="summary-row">
          <span>Versand:</span>
          <span>{shipping === 0 ? 'GRATIS' : shipping.toFixed(2) + ' €'}</span>
        </div>
        {shipping === 0 && <p style={{color: '#067d62', fontSize: '0.9rem'}}>✓ Kostenloser Versand ab 29€</p>}
        <div className="summary-row summary-total">
          <span>Gesamt:</span>
          <span>{total.toFixed(2)} €</span>
        </div>
        <button 
          className="btn btn-prime" 
          onClick={placeOrder} 
          disabled={!selectedAddress || !selectedPayment || cartItems.length === 0}
          style={{opacity: (!selectedAddress || !selectedPayment || cartItems.length === 0) ? 0.5 : 1}}
        >
          Jetzt kaufen
        </button>
        {cartItems.length === 0 && <p style={{color: '#c7511f', marginTop: '1rem', textAlign: 'center'}}>Warenkorb ist leer</p>}
      </div>
    </div>
  );
}

export default Checkout;
