import React, { useState, useEffect } from 'react';

function Orders() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    fetch('http://localhost:5000/api/orders', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setOrders(data));
  }, []);

  return (
    <div className="container">
      <div className="orders-list">
        <h2>📦 Meine Bestellungen</h2>
        {orders.length === 0 ? (
          <div style={{textAlign: 'center', padding: '3rem'}}>
            <p style={{fontSize: '1.2rem', color: '#666'}}>Keine Bestellungen vorhanden</p>
            <button className="btn btn-prime" onClick={() => window.location.href = '/'} style={{marginTop: '1rem', width: 'auto', padding: '0.75rem 2rem'}}>Jetzt einkaufen</button>
          </div>
        ) : (
          orders.map(order => (
            <div key={order.id} className="order-item">
              <div className="order-header">
                <div>
                  <strong>Bestellung #{order.id}</strong>
                  <p style={{color: '#666', marginTop: '0.25rem'}}>{new Date(order.createdAt).toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
                <div style={{textAlign: 'right'}}>
                  <div className="order-status">{order.status}</div>
                  <p style={{marginTop: '0.5rem'}}><strong style={{fontSize: '1.2rem', color: '#B12704'}}>{order.total.toFixed(2)} €</strong></p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Orders;
