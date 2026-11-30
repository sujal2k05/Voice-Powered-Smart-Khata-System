import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { transactionService } from '../services/transactionService';
import { ReceiptModal } from '../components/ReceiptModal';
import { 
  History, 
  Search, 
  Receipt, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Clock, 
  Filter,
  RefreshCw 
} from 'lucide-react';

export const Transactions = () => {
  const { t } = useLanguage();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Receipt Modal
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState(null);

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const type = typeFilter === 'ALL' ? null : typeFilter;
      const res = await transactionService.getAll(null, type);
      setTransactions(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [typeFilter]);

  const handleOpenReceipt = async (transactionId) => {
    try {
      const rec = await transactionService.getReceipt(transactionId);
      setCurrentReceipt(rec);
      setReceiptModalOpen(true);
    } catch (err) {
      alert("Failed to load receipt");
    }
  };

  const filteredTransactions = transactions.filter(tx => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return tx.customerName.toLowerCase().includes(q) || (tx.description && tx.description.toLowerCase().includes(q));
  });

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
            {t('transactionsTitle')}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>
            Auditable transaction ledger, credit purchases, payments & receipts
          </p>
        </div>
        <button
          onClick={fetchTransactions}
          className="btn btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.85rem' }}
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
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
            placeholder={t('searchTransactions')}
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

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setTypeFilter('ALL')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              background: typeFilter === 'ALL' ? 'var(--color-primary)' : '#FFFFFF',
              color: typeFilter === 'ALL' ? '#FFFFFF' : 'var(--color-text)',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            {t('allTypes')}
          </button>
          <button
            onClick={() => setTypeFilter('CREDIT')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              background: typeFilter === 'CREDIT' ? 'var(--color-accent)' : '#FFFFFF',
              color: typeFilter === 'CREDIT' ? '#FFFFFF' : 'var(--color-text)',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            {t('credit')}
          </button>
          <button
            onClick={() => setTypeFilter('PAYMENT')}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              background: typeFilter === 'PAYMENT' ? 'var(--color-success)' : '#FFFFFF',
              color: typeFilter === 'PAYMENT' ? '#FFFFFF' : 'var(--color-text)',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            {t('payment')}
          </button>
        </div>
      </div>

      {/* Transactions List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-text-muted)' }}>
          <RefreshCw className="spin" size={24} style={{ margin: '0 auto 8px' }} />
          <div>Loading transactions...</div>
        </div>
      ) : filteredTransactions.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredTransactions.map((tx) => (
            <div
              key={tx.id}
              className="card"
              style={{
                backgroundColor: '#FFFFFF',
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: tx.transactionType === 'CREDIT' ? 'var(--color-accent-light)' : 'var(--color-success-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: tx.transactionType === 'CREDIT' ? 'var(--color-accent)' : 'var(--color-success)'
                }}>
                  {tx.transactionType === 'CREDIT' ? <ArrowUpRight size={22} /> : <ArrowDownLeft size={22} />}
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--color-primary-dark)' }}>
                      {tx.customerName}
                    </h3>
                    <span className={`badge ${tx.transactionType === 'CREDIT' ? 'badge-credit' : 'badge-payment'}`} style={{ fontSize: '0.68rem' }}>
                      {tx.transactionType}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.85rem', color: 'var(--color-text)', marginTop: '2px' }}>
                    {tx.description}
                  </div>

                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                    <Clock size={12} />
                    <span>{new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span>• Receipt: BOLI-{String(tx.id).padStart(6, '0')}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{
                    fontSize: '1.3rem',
                    fontWeight: 700,
                    color: tx.transactionType === 'CREDIT' ? 'var(--color-accent)' : 'var(--color-success)'
                  }}>
                    {tx.transactionType === 'CREDIT' ? '+' : '-'}₹{tx.totalAmount}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                    Balance: <b style={{ color: 'var(--color-primary)' }}>₹{tx.balanceAfter}</b>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenReceipt(tx.id)}
                  className="btn btn-secondary"
                  style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                >
                  <Receipt size={16} />
                  <span>{t('receipt')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--color-text-muted)' }}>
          No transactions match your search.
        </div>
      )}

      {/* Digital Receipt Modal */}
      {receiptModalOpen && currentReceipt && (
        <ReceiptModal
          receipt={currentReceipt}
          onClose={() => setReceiptModalOpen(false)}
        />
      )}
    </div>
  );
};
