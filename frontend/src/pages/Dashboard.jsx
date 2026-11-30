import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { dashboardService } from '../services/dashboardService';
import { transactionService } from '../services/transactionService';
import { ReceiptModal } from '../components/ReceiptModal';
import { 
  Mic, 
  Users, 
  Package, 
  TrendingUp, 
  ArrowDownLeft, 
  ArrowUpRight, 
  PlusCircle, 
  Send, 
  Receipt, 
  RefreshCw,
  Clock,
  CheckCircle,
  Copy
} from 'lucide-react';

export const Dashboard = () => {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState(null);
  const [reminderModal, setReminderModal] = useState(null);
  const [reminderCopied, setReminderCopied] = useState(false);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const res = await dashboardService.getStats();
      setData(res);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleOpenReceipt = async (transactionId) => {
    try {
      const rec = await transactionService.getReceipt(transactionId);
      setCurrentReceipt(rec);
      setReceiptModalOpen(true);
    } catch (err) {
      alert("Failed to load receipt");
    }
  };

  const handleOpenReminder = async (customerId) => {
    try {
      const reminderData = await dashboardService.getReminder(customerId);
      setReminderModal(reminderData);
      setReminderCopied(false);
    } catch (err) {
      alert("Failed to load reminder message");
    }
  };

  const copyReminderText = (text) => {
    navigator.clipboard.writeText(text);
    setReminderCopied(true);
    setTimeout(() => setReminderCopied(false), 2000);
  };

  return (
    <div className="container" style={{ padding: '24px 16px' }}>
      {/* Top Banner / Welcome */}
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
            {t('navDashboard')}
          </h1>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>
            Live shop performance, outstanding customer ledger & daily khata
          </p>
        </div>
        <button
          onClick={fetchDashboardData}
          className="btn btn-secondary"
          style={{ padding: '8px 14px', fontSize: '0.85rem' }}
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Main Financial Statistics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        {/* Total Outstanding Dues */}
        <div className="card" style={{
          borderLeft: '5px solid var(--color-accent)',
          backgroundColor: '#FFFFFF'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                {t('totalOutstanding')}
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-accent)', marginTop: '4px' }}>
                ₹{data?.totalOutstanding || '0.00'}
              </div>
            </div>
            <div style={{
              backgroundColor: 'var(--color-accent-light)',
              padding: '10px',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-accent)'
            }}>
              <TrendingUp size={24} />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '8px' }}>
            Total pending credit owed by customers
          </div>
        </div>

        {/* Today's Sales */}
        <div className="card" style={{
          borderLeft: '5px solid var(--color-primary)',
          backgroundColor: '#FFFFFF'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                {t('todaySales')}
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-primary)', marginTop: '4px' }}>
                ₹{data?.todaySales || '0.00'}
              </div>
            </div>
            <div style={{
              backgroundColor: 'var(--color-primary-light)',
              padding: '10px',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-primary)'
            }}>
              <ArrowUpRight size={24} />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '8px' }}>
            {data?.todayTransactionCount || 0} transactions recorded today
          </div>
        </div>

        {/* Today's Payments Received */}
        <div className="card" style={{
          borderLeft: '5px solid var(--color-success)',
          backgroundColor: '#FFFFFF'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                {t('todayPayments')}
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-success)', marginTop: '4px' }}>
                ₹{data?.todayPayments || '0.00'}
              </div>
            </div>
            <div style={{
              backgroundColor: 'var(--color-success-light)',
              padding: '10px',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-success)'
            }}>
              <ArrowDownLeft size={24} />
            </div>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '8px' }}>
            Cash / UPI payments cleared today
          </div>
        </div>

        {/* Catalog & Customers Stats */}
        <div className="card" style={{
          borderLeft: '5px solid var(--color-info)',
          backgroundColor: '#FFFFFF'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                Shop Network
              </div>
              <div style={{ display: 'flex', gap: '16px', marginTop: '6px' }}>
                <div>
                  <span style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                    {data?.activeCustomersCount || 0}
                  </span>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{t('activeCustomers')}</div>
                </div>
                <div style={{ borderLeft: '1px solid var(--color-border)', paddingLeft: '16px' }}>
                  <span style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                    {data?.activeProductsCount || 0}
                  </span>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{t('activeProducts')}</div>
                </div>
              </div>
            </div>
            <div style={{
              backgroundColor: '#EDF3F8',
              padding: '10px',
              borderRadius: 'var(--radius-md)',
              color: 'var(--color-info)'
            }}>
              <Package size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* QUICK ACTIONS ROW */}
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '1.15rem', marginBottom: '12px', color: 'var(--color-primary-dark)' }}>
          {t('quickActions')}
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: '12px'
        }}>
          {/* Main Voice Button */}
          <NavLink
            to="/voice"
            className="btn"
            style={{
              backgroundColor: 'var(--color-accent)',
              color: '#FFFFFF',
              padding: '14px 16px',
              justifyContent: 'flex-start',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 4px 12px rgba(201, 107, 67, 0.25)'
            }}
          >
            <Mic size={22} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{t('navVoice')}</div>
              <div style={{ fontSize: '0.72rem', opacity: 0.9 }}>Speak to bill & credit</div>
            </div>
          </NavLink>

          <NavLink
            to="/customers"
            className="btn btn-secondary"
            style={{
              padding: '14px 16px',
              justifyContent: 'flex-start',
              backgroundColor: '#FFFFFF'
            }}
          >
            <Users size={20} color="var(--color-primary)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t('addCustomer')}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Manage Khata</div>
            </div>
          </NavLink>

          <NavLink
            to="/products"
            className="btn btn-secondary"
            style={{
              padding: '14px 16px',
              justifyContent: 'flex-start',
              backgroundColor: '#FFFFFF'
            }}
          >
            <Package size={20} color="var(--color-primary)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t('addProduct')}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Catalog & Rates</div>
            </div>
          </NavLink>

          <NavLink
            to="/transactions"
            className="btn btn-secondary"
            style={{
              padding: '14px 16px',
              justifyContent: 'flex-start',
              backgroundColor: '#FFFFFF'
            }}
          >
            <Receipt size={20} color="var(--color-primary)" />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t('navTransactions')}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>Bills & Receipts</div>
            </div>
          </NavLink>
        </div>
      </div>

      {/* TWO COLUMN SECTION: Dues & Recent Activity */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '20px'
      }}>
        {/* Pending Dues Section */}
        <div className="card" style={{ backgroundColor: '#FFFFFF' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            borderBottom: '1px solid var(--color-border)',
            paddingBottom: '12px'
          }}>
            <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--color-primary-dark)' }}>
              {t('pendingDues')}
            </h3>
            <NavLink to="/customers" style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              {t('viewAll')} →
            </NavLink>
          </div>

          {data?.topDuesCustomers && data.topDuesCustomers.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data.topDuesCustomers.map((cust) => (
                <div
                  key={cust.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: 'var(--color-bg)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{cust.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {cust.mobile || 'No mobile'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: 'var(--color-accent)', fontSize: '0.95rem' }}>
                        ₹{cust.balance}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Due</div>
                    </div>
                    <button
                      onClick={() => handleOpenReminder(cust.id)}
                      className="btn btn-secondary"
                      title={t('sendReminder')}
                      style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                    >
                      <Send size={13} />
                      <span>Reminder</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              <CheckCircle size={32} color="var(--color-success)" style={{ margin: '0 auto 8px' }} />
              <div>{t('noDues')}</div>
            </div>
          )}
        </div>

        {/* Recent Transactions Section */}
        <div className="card" style={{ backgroundColor: '#FFFFFF' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            borderBottom: '1px solid var(--color-border)',
            paddingBottom: '12px'
          }}>
            <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--color-primary-dark)' }}>
              {t('recentActivity')}
            </h3>
            <NavLink to="/transactions" style={{ fontSize: '0.8rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              {t('viewAll')} →
            </NavLink>
          </div>

          {data?.recentTransactions && data.recentTransactions.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    backgroundColor: '#FFFFFF'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: tx.transactionType === 'CREDIT' ? 'var(--color-accent-light)' : 'var(--color-success-light)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: tx.transactionType === 'CREDIT' ? 'var(--color-accent)' : 'var(--color-success)'
                    }}>
                      {tx.transactionType === 'CREDIT' ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{tx.customerName}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={11} />
                        <span>{tx.createdAt ? new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                        <span>•</span>
                        <span>{tx.description}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                      title="View Bill Receipt"
                      style={{ padding: '6px 8px' }}
                    >
                      <Receipt size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              {t('noTransactionsYet')}
            </div>
          )}
        </div>
      </div>

      {/* Reminder Message Modal */}
      {reminderModal && (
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
          zIndex: 100
        }}>
          <div className="card" style={{ maxWidth: '480px', width: '100%', backgroundColor: '#FFFFFF' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '8px', color: 'var(--color-primary-dark)' }}>
              Payment Reminder for {reminderModal.customerName}
            </h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginBottom: '14px' }}>
              Pending Dues: <b style={{ color: 'var(--color-accent)' }}>₹{reminderModal.balance}</b>
            </p>

            <div style={{ marginBottom: '12px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>Hindi Reminder:</div>
              <div style={{ backgroundColor: 'var(--color-bg)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', marginTop: '4px' }}>
                {reminderModal.reminderHi}
              </div>
              <button onClick={() => copyReminderText(reminderModal.reminderHi)} className="btn btn-secondary" style={{ marginTop: '4px', fontSize: '0.75rem', padding: '4px 8px' }}>
                <Copy size={12} /> <span>Copy Hindi</span>
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>Marathi Reminder:</div>
              <div style={{ backgroundColor: 'var(--color-bg)', padding: '8px 12px', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', marginTop: '4px' }}>
                {reminderModal.reminderMr}
              </div>
              <button onClick={() => copyReminderText(reminderModal.reminderMr)} className="btn btn-secondary" style={{ marginTop: '4px', fontSize: '0.75rem', padding: '4px 8px' }}>
                <Copy size={12} /> <span>Copy Marathi</span>
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button onClick={() => setReminderModal(null)} className="btn btn-secondary" style={{ padding: '8px 16px' }}>
                Close
              </button>
              {reminderModal.mobile && (
                <a
                  href={`https://api.whatsapp.com/send?phone=91${reminderModal.mobile}&text=${encodeURIComponent(reminderModal.reminderHi)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-success"
                  style={{ padding: '8px 16px' }}
                >
                  Send via WhatsApp
                </a>
              )}
            </div>
          </div>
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
