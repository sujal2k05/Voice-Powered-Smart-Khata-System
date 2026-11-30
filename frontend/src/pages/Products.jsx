import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { productService } from '../services/productService';
import { 
  Package, 
  Search, 
  Plus, 
  Edit2, 
  Tag, 
  X, 
  Check, 
  RefreshCw, 
  AlertCircle,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';

export const Products = () => {
  const { t } = useLanguage();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Add / Edit Product Modal
  const [showProductModal, setShowProductModal] = useState(false);
  const [modalMode, setModalMode] = useState('ADD'); // 'ADD' or 'EDIT'
  const [currentProductId, setCurrentProductId] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('PIECE');
  const [barcode, setBarcode] = useState('');
  const [description, setDescription] = useState('');
  const [aliases, setAliases] = useState([]);
  const [newAliasInput, setNewAliasInput] = useState('');

  // Quick Price Update Modal
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [priceUpdateProduct, setPriceUpdateProduct] = useState(null);
  const [updatedPrice, setUpdatedPrice] = useState('');

  const fetchProductsAndCategories = async () => {
    setLoading(true);
    try {
      let res;
      if (searchQuery.trim()) {
        res = await productService.search(searchQuery);
      } else {
        res = await productService.getAll(false);
      }
      setProducts(res);

      const cats = await productService.getCategories();
      setCategories(cats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductsAndCategories();
  }, [searchQuery]);

  const handleOpenAddModal = () => {
    setModalMode('ADD');
    setCurrentProductId(null);
    setName('');
    setCategory('Grocery');
    setPrice('');
    setUnit('KG');
    setBarcode('');
    setDescription('');
    setAliases([]);
    setNewAliasInput('');
    setShowProductModal(true);
  };

  const handleOpenEditModal = (p) => {
    setModalMode('EDIT');
    setCurrentProductId(p.id);
    setName(p.name);
    setCategory(p.category);
    setPrice(p.price.toString());
    setUnit(p.unit);
    setBarcode(p.barcode || '');
    setDescription(p.description || '');
    setAliases(p.aliases || []);
    setNewAliasInput('');
    setShowProductModal(true);
  };

  const handleAddAliasChip = () => {
    const a = newAliasInput.trim();
    if (a && !aliases.includes(a)) {
      setAliases([...aliases, a]);
      setNewAliasInput('');
    }
  };

  const handleRemoveAliasChip = (aliasToRemove) => {
    setAliases(aliases.filter(a => a !== aliasToRemove));
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!name.trim() || !price) return;

    const payload = {
      name: name.trim(),
      category: category.trim(),
      price: parseFloat(price),
      unit,
      barcode: barcode.trim(),
      description: description.trim(),
      aliases
    };

    try {
      if (modalMode === 'ADD') {
        await productService.create(payload);
      } else {
        await productService.update(currentProductId, payload);
      }
      setShowProductModal(false);
      fetchProductsAndCategories();
    } catch (err) {
      alert(err.message || "Failed to save product");
    }
  };

  const handleOpenPriceModal = (p) => {
    setPriceUpdateProduct(p);
    setUpdatedPrice(p.price.toString());
    setShowPriceModal(true);
  };

  const handleUpdatePrice = async (e) => {
    e.preventDefault();
    if (!priceUpdateProduct || !updatedPrice) return;

    try {
      await productService.updatePrice(priceUpdateProduct.id, parseFloat(updatedPrice));
      setShowPriceModal(false);
      fetchProductsAndCategories();
    } catch (err) {
      alert(err.message || "Failed to update price");
    }
  };

  const handleToggleStatus = async (p) => {
    try {
      await productService.updateStatus(p.id, !p.active);
      fetchProductsAndCategories();
    } catch (err) {
      alert(err.message || "Failed to update status");
    }
  };

  const filteredProducts = selectedCategory === 'ALL'
    ? products
    : products.filter(p => p.category.toLowerCase() === selectedCategory.toLowerCase());

  return (
    <div className="container" style={{ padding: '24px 16px' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', color: 'var(--color-primary-dark)' }}>
            {t('productsTitle')}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>
            Universal catalog — any product, custom categories & spoken aliases
          </p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="btn btn-primary"
          style={{ padding: '10px 18px' }}
        >
          <Plus size={18} />
          <span>{t('addProduct')}</span>
        </button>
      </div>

      {/* Search & Category Filter */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          marginBottom: '12px'
        }}>
          <Search size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '12px' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchProduct')}
            style={{
              width: '100%',
              padding: '10px 12px 10px 38px',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              backgroundColor: '#FFFFFF',
              fontSize: '0.9rem',
              outline: 'none'
            }}
          />
        </div>

        {/* Category Pills */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          <button
            onClick={() => setSelectedCategory('ALL')}
            style={{
              padding: '6px 14px',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--color-border)',
              background: selectedCategory === 'ALL' ? 'var(--color-primary)' : '#FFFFFF',
              color: selectedCategory === 'ALL' ? '#FFFFFF' : 'var(--color-text)',
              fontSize: '0.82rem',
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            {t('allCategories')}
          </button>
          {categories.map((cat, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '6px 14px',
                borderRadius: 'var(--radius-full)',
                border: '1px solid var(--color-border)',
                background: selectedCategory === cat ? 'var(--color-primary)' : '#FFFFFF',
                color: selectedCategory === cat ? '#FFFFFF' : 'var(--color-text)',
                fontSize: '0.82rem',
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Cards Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-text-muted)' }}>
          <RefreshCw className="spin" size={24} style={{ margin: '0 auto 8px' }} />
          <div>Loading shop products...</div>
        </div>
      ) : filteredProducts.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '16px'
        }}>
          {filteredProducts.map((p) => (
            <div
              key={p.id}
              className="card"
              style={{
                backgroundColor: '#FFFFFF',
                opacity: p.active ? 1 : 0.6,
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                  <span className="badge badge-neutral" style={{ fontSize: '0.72rem' }}>
                    {p.category}
                  </span>
                  <button
                    onClick={() => handleToggleStatus(p)}
                    title={p.active ? "Deactivate product" : "Activate product"}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: p.active ? 'var(--color-success)' : 'var(--color-text-muted)' }}
                  >
                    {p.active ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                  </button>
                </div>

                <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary-dark)', marginBottom: '4px' }}>
                  {p.name}
                </h3>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '1.4rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>
                    ₹{p.price}
                  </span>
                  <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
                    / {p.unitDisplayName || p.unit}
                  </span>
                </div>

                {/* Aliases Chips */}
                {p.aliases && p.aliases.length > 0 && (
                  <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                      Recognized Voice Names:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {p.aliases.map((al, idx) => (
                        <span
                          key={idx}
                          style={{
                            backgroundColor: 'var(--color-bg)',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '2px 8px',
                            fontSize: '0.75rem',
                            color: '#555'
                          }}
                        >
                          {al}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div style={{
                display: 'flex',
                gap: '8px',
                borderTop: '1px solid var(--color-border)',
                paddingTop: '10px',
                marginTop: '10px'
              }}>
                <button
                  onClick={() => handleOpenPriceModal(p)}
                  className="btn btn-secondary"
                  style={{ flex: 1, padding: '6px 10px', fontSize: '0.8rem' }}
                >
                  {t('editPrice')}
                </button>
                <button
                  onClick={() => handleOpenEditModal(p)}
                  className="btn btn-secondary"
                  style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                >
                  <Edit2 size={14} />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-text-muted)' }}>
          {t('noProductsFound')}
        </div>
      )}

      {/* QUICK PRICE UPDATE MODAL */}
      {showPriceModal && priceUpdateProduct && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          zIndex: 90
        }}>
          <div className="card" style={{ maxWidth: '380px', width: '100%', backgroundColor: '#FFFFFF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                {t('editPrice')} — {priceUpdateProduct.name}
              </h3>
              <button onClick={() => setShowPriceModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdatePrice} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  New Price per {priceUpdateProduct.unitDisplayName || priceUpdateProduct.unit} (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={updatedPrice}
                  onChange={(e) => setUpdatedPrice(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '1.15rem', fontWeight: 'bold' }}
                />
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                * Older transactions will preserve their historical price snapshot.
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowPriceModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Price
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {showProductModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          zIndex: 90
        }}>
          <div className="card" style={{ maxWidth: '520px', width: '100%', maxHeight: '90vh', overflowY: 'auto', backgroundColor: '#FFFFFF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.2rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                {modalMode === 'ADD' ? t('addProduct') : "Edit Product"}
              </h3>
              <button onClick={() => setShowProductModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Basmati Rice / Maggi / Notebook"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                    {t('category')} *
                  </label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="e.g. Grocery, Stationery, Tools"
                    style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                    {t('unit')} *
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
                  >
                    <option value="KG">Kilogram (kg)</option>
                    <option value="G">Gram (g)</option>
                    <option value="LITRE">Litre (litre)</option>
                    <option value="ML">Millilitre (ml)</option>
                    <option value="PIECE">Piece</option>
                    <option value="PACKET">Packet</option>
                    <option value="BOX">Box</option>
                    <option value="BOTTLE">Bottle</option>
                    <option value="DOZEN">Dozen</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  {t('sellingPrice')} (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g. 60"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '1rem', fontWeight: 'bold' }}
                />
              </div>

              {/* Aliases Manager */}
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  {t('aliases')} (Spoken names in Hindi, Marathi, etc.)
                </label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input
                    type="text"
                    value={newAliasInput}
                    onChange={(e) => setNewAliasInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddAliasChip();
                      }
                    }}
                    placeholder={t('addAliasPrompt')}
                    style={{ flex: 1, padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.85rem' }}
                  />
                  <button type="button" onClick={handleAddAliasChip} className="btn btn-secondary" style={{ padding: '8px 14px' }}>
                    Add
                  </button>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {aliases.map((al, idx) => (
                    <span
                      key={idx}
                      style={{
                        backgroundColor: 'var(--color-primary-light)',
                        border: '1px solid var(--color-primary)',
                        color: 'var(--color-primary-dark)',
                        borderRadius: 'var(--radius-full)',
                        padding: '4px 10px',
                        fontSize: '0.8rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      {al}
                      <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleRemoveAliasChip(al)} />
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button type="button" onClick={() => setShowProductModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {t('saveProduct')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
