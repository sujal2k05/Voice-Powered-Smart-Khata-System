import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { customerService } from '../services/customerService';
import { transactionService } from '../services/transactionService';
import { ReceiptModal } from '../components/ReceiptModal';
import { 
  Users, 
  Search, 
  UserPlus, 
  Phone, 
  MapPin, 
  Receipt, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Plus, 
  X, 
  History,
  TrendingDown,
  RefreshCw,
  Send
} from 'lucide-react';

export const Customers = () => {
  const { t } = useLanguage();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [duesOnly, setDuesOnly] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerMobile, setNewCustomerMobile] = useState('');
  const [newCustomerAddress, setNewCustomerAddress] = useState('');


  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerTransactions, setCustomerTransactions] = useState([]);
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Record Payment Modal
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDesc, setPaymentDesc] = useState('');

  // Receipt Modal
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState(null);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      let res;
      if (searchQuery.trim()) {
        res = await customerService.search(searchQuery);
      } else {
        res = await customerService.getAll(duesOnly);
      }
      setCustomers(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [searchQuery, duesOnly]);

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    if (!newCustomerName.trim()) return;

    try {
      await customerService.create({
        name: newCustomerName.trim(),
        mobile: newCustomerMobile.trim(),
        address: newCustomerAddress.trim()
      });
      setShowAddModal(false);
      setNewCustomerName('');
      setNewCustomerMobile('');
      setNewCustomerAddress('');
      fetchCustomers();
    } catch (err) {
      alert(err.message || "Failed to create customer");
    }
  };

  const handleSelectCustomer = async (cust) => {
    setSelectedCustomer(cust);
    setLoadingLedger(true);
    try {
      const profile = await customerService.getById(cust.id);
      setSelectedCustomer(profile);
      const txs = await transactionService.getAll(cust.id);
      setCustomerTransactions(txs);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLedger(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!selectedCustomer || !paymentAmount) return;

    try {
      await transactionService.recordPayment({
        customerId: selectedCustomer.id,
        amount: parseFloat(paymentAmount),
        description: paymentDesc || `Payment received: ₹${paymentAmount}`
      });
      setShowPaymentModal(false);
      setPaymentAmount('');
      setPaymentDesc('');
      // Refresh current customer and customer list
      handleSelectCustomer(selectedCustomer);
      fetchCustomers();
    } catch (err) {
      alert(err.message || "Payment recording failed");
    }
  };

  const handleOpenReceipt = async (transactionId) => {
    try {
      const rec = await transactionService.getReceipt(transactionId);
      setCurrentReceipt(rec);
      setReceiptModalOpen(true);
    } catch (err) {
      alert("Failed to load receipt");
    }
  };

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
            {t('customersTitle')}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>
            Manage digital ledger, customer balances, purchases & payments
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn btn-primary"
          style={{ padding: '10px 18px' }}
        >
          <UserPlus size={18} />
          <span>{t('addCustomer')}</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '20px',
        flexWrap: 'wrap',
        alignItems: 'center'
      }}>
        <div style={{
          flex: '1 1 260px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center'
        }}>
          <Search size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '12px' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('searchCustomer')}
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
        <button
          onClick={() => setDuesOnly(!duesOnly)}
          className={`btn ${duesOnly ? 'btn-accent' : 'btn-secondary'}`}
          style={{ padding: '9px 16px', fontSize: '0.85rem' }}
        >
          {duesOnly ? "Showing Customers With Dues Only" : "Filter: Pending Dues Only"}
        </button>
      </div>

      {/* Customer Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-text-muted)' }}>
          <RefreshCw className="spin" size={24} style={{ margin: '0 auto 8px' }} />
          <div>Loading customer accounts...</div>
        </div>
      ) : customers.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '16px'
        }}>
          {customers.map((c) => (
            <div
              key={c.id}
              onClick={() => handleSelectCustomer(c)}
              className="card"
              style={{
                cursor: 'pointer',
                backgroundColor: '#FFFFFF',
                transition: 'all 0.15s ease',
                borderLeft: c.balance > 0 ? '4px solid var(--color-accent)' : '4px solid var(--color-success)'
              }}
              onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--color-primary)'}
              onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                  <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                    {c.name}
                  </h3>
                  {c.mobile && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <Phone size={12} />
                      <span>{c.mobile}</span>
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    color: c.balance > 0 ? 'var(--color-accent)' : 'var(--color-success)'
                  }}>
                    ₹{c.balance}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                    {c.balance > 0 ? 'Due Balance' : 'Cleared'}
                  </div>
                </div>
              </div>

              {c.address && (
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '8px' }}>
                  <MapPin size={12} />
                  <span>{c.address}</span>
                </div>
              )}

              <div style={{
                borderTop: '1px solid var(--color-border)',
                paddingTop: '8px',
                marginTop: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.78rem',
                color: 'var(--color-primary)',
                fontWeight: 600
              }}>
                <span>Open Digital Ledger →</span>
                <span className={`badge ${c.balance > 0 ? 'badge-credit' : 'badge-payment'}`}>
                  {c.balance > 0 ? 'Pending' : 'Clear'}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-text-muted)' }}>
          {t('noCustomersFound')}
        </div>
      )}

      {/* CUSTOMER PROFILE & LEDGER MODAL */}
      {selectedCustomer && (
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
          zIndex: 80
        }}>
          <div className="card" style={{
            maxWidth: '680px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            backgroundColor: '#FFFFFF',
            position: 'relative'
          }}>
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              borderBottom: '1px solid var(--color-border)',
              paddingBottom: '14px',
              marginBottom: '16px'
            }}>
              <div>
                <h2 style={{ fontSize: '1.35rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                  {selectedCustomer.name}
                </h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                  {selectedCustomer.mobile ? `Ph: ${selectedCustomer.mobile}` : 'No phone'} {selectedCustomer.address ? `• ${selectedCustomer.address}` : ''}
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <X size={22} color="var(--color-text-muted)" />
              </button>
            </div>

            {/* Financial Ledger Banner */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px',
              backgroundColor: 'var(--color-bg)',
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              marginBottom: '20px',
              textAlign: 'center'
            }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{t('currentBalance')}</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color: selectedCustomer.balance > 0 ? 'var(--color-accent)' : 'var(--color-success)', marginTop: '2px' }}>
                  ₹{selectedCustomer.balance}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{t('totalPurchases')}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--color-primary)', marginTop: '2px' }}>
                  ₹{selectedCustomer.totalPurchases || '0.00'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>{t('totalPaid')}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--color-success)', marginTop: '2px' }}>
                  ₹{selectedCustomer.totalPayments || '0.00'}
                </div>
              </div>
            </div>

            {/* Quick Actions for this customer */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <button
                onClick={() => setShowPaymentModal(true)}
                className="btn btn-success"
                style={{ flex: 1, padding: '10px' }}
              >
                <ArrowDownLeft size={16} />
                <span>{t('recordPayment')}</span>
              </button>
              {selectedCustomer.mobile && (
                <a
                  href={`https://api.whatsapp.com/send?phone=91${selectedCustomer.mobile}&text=${encodeURIComponent(`नमस्ते ${selectedCustomer.name} जी, आपकी बकाया राशि ₹${selectedCustomer.balance} है।`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary"
                  style={{ padding: '10px 14px' }}
                >
                  <Send size={16} />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>

            {/* Ledger Transactions Table */}
            <h3 style={{ fontSize: '1.05rem', marginBottom: '12px', color: 'var(--color-primary-dark)' }}>
              {t('transactionHistory')}
            </h3>

            {loadingLedger ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <RefreshCw className="spin" size={20} />
              </div>
            ) : customerTransactions.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {customerTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '10px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                        {tx.description}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{
                          fontWeight: 700,
                          fontSize: '0.95rem',
                          color: tx.transactionType === 'CREDIT' ? 'var(--color-accent)' : 'var(--color-success)'
                        }}>
                          {tx.transactionType === 'CREDIT' ? '+' : '-'}₹{tx.totalAmount}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                          Bal: ₹{tx.balanceAfter}
                        </div>
                      </div>
                      <button
                        onClick={() => handleOpenReceipt(tx.id)}
                        className="btn btn-secondary"
                        style={{ padding: '6px 8px' }}
                        title="View Bill Receipt"
                      >
                        <Receipt size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                No transaction records found for this customer.
              </div>
            )}
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {showPaymentModal && selectedCustomer && (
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
          <div className="card" style={{ maxWidth: '420px', width: '100%', backgroundColor: '#FFFFFF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                {t('recordPayment')} — {selectedCustomer.name}
              </h3>
              <button onClick={() => setShowPaymentModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
              Current Pending Balance: <b style={{ color: 'var(--color-accent)' }}>₹{selectedCustomer.balance}</b>
            </p>
            <form onSubmit={handleRecordPayment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  Payment Amount (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="e.g. 500"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '1.1rem', fontWeight: 'bold' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  Note / Description
                </label>
                <input
                  type="text"
                  value={paymentDesc}
                  onChange={(e) => setPaymentDesc(e.target.value)}
                  placeholder="e.g. Cash payment / GPay"
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.9rem' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowPaymentModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-success">
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {showAddModal && (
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
          <div className="card" style={{ maxWidth: '440px', width: '100%', backgroundColor: '#FFFFFF' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                {t('addCustomer')}
              </h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  {t('customerName')} *
                </label>
                <input
                  type="text"
                  required
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  {t('mobileNumber')}
                </label>
                <input
                  type="tel"
                  value={newCustomerMobile}
                  onChange={(e) => setNewCustomerMobile(e.target.value)}
                  placeholder="e.g. 9876543210"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                  {t('address')}
                </label>
                <input
                  type="text"
                  value={newCustomerAddress}
                  onChange={(e) => setNewCustomerAddress(e.target.value)}
                  placeholder="e.g. Main Market, Shop 4"
                  style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {t('saveCustomer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptModalOpen && currentReceipt && (
        <ReceiptModal
          receipt={currentReceipt}
          onClose={() => setReceiptModalOpen(false)}
        />
      )}
    </div>
  );
};
