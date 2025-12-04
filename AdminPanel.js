import React, { useState, useEffect } from 'react';

function AdminPanel() {
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', price: '', category: '', stock: '', image: null });

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    const res = await fetch('http://localhost:5000/api/products');
    const data = await res.json();
    setProducts(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const form = new FormData();
    form.append('name', formData.name);
    form.append('description', formData.description);
    form.append('price', formData.price);
    form.append('category', formData.category);
    form.append('stock', formData.stock);
    if (formData.image) form.append('image', formData.image);

    const url = editProduct ? `http://localhost:5000/api/products/${editProduct.id}` : 'http://localhost:5000/api/products';
    const method = editProduct ? 'PUT' : 'POST';

    await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });

    setShowModal(false);
    setEditProduct(null);
    setFormData({ name: '', description: '', price: '', category: '', stock: '', image: null });
    loadProducts();
  };

  const deleteProduct = async (id) => {
    if (!window.confirm('Produkt wirklich löschen?')) return;
    const token = localStorage.getItem('token');
    await fetch(`http://localhost:5000/api/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    loadProducts();
  };

  const openEditModal = (product) => {
    setEditProduct(product);
    setFormData({ name: product.name, description: product.description, price: product.price, category: product.category, stock: product.stock, image: null });
    setShowModal(true);
  };

  return (
    <div className="container">
      <div className="admin-panel">
        <div className="admin-header">
          <h2>⚙️ Admin Panel - Produktverwaltung</h2>
          <button className="btn btn-prime btn-small" onClick={() => { setEditProduct(null); setFormData({ name: '', description: '', price: '', category: '', stock: '', image: null }); setShowModal(true); }}>
            + Neues Produkt
          </button>
        </div>
        <div className="admin-products">
          {products.map(product => (
            <div key={product.id} className="admin-product-item">
              <img src={product.image ? `http://localhost:5000${product.image}` : 'https://via.placeholder.com/80'} alt={product.name} />
              <div className="admin-product-info">
                <h3>{product.name}</h3>
                <p>{product.price.toFixed(2)} € | Lager: {product.stock}</p>
              </div>
              <div className="admin-product-actions">
                <button className="btn btn-secondary btn-small" onClick={() => openEditModal(product)}>Bearbeiten</button>
                <button className="btn btn-danger btn-small" onClick={() => deleteProduct(product.id)}>Löschen</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="modal" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editProduct ? 'Produkt bearbeiten' : 'Neues Produkt'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Name</label>
                <input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Beschreibung</label>
                <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows="3" />
              </div>
              <div className="form-group">
                <label>Preis (€)</label>
                <input type="number" step="0.01" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Kategorie</label>
                <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})} required>
                  <option value="">Wähle Kategorie</option>
                  <option value="Elektronik">Elektronik</option>
                  <option value="Mode">Mode</option>
                  <option value="Bücher">Bücher</option>
                  <option value="Sport">Sport</option>
                  <option value="Haushalt">Haushalt</option>
                </select>
              </div>
              <div className="form-group">
                <label>Lagerbestand</label>
                <input type="number" value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Bild</label>
                <input type="file" accept="image/*" onChange={(e) => setFormData({...formData, image: e.target.files[0]})} />
              </div>
              <button type="submit" className="btn">Speichern</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPanel;
