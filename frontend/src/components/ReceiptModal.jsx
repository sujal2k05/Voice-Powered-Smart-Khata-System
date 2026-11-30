import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { Printer, Share2, Copy, X, Check } from 'lucide-react';

export const ReceiptModal = ({ receipt, onClose }) => {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!receipt) return null;

  const handleCopy = () => {
    if (receipt.formattedReceiptText) {
      navigator.clipboard.writeText(receipt.formattedReceiptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `${receipt.shopName} - Bill ${receipt.receiptNumber}`,
        text: receipt.formattedReceiptText
      }).catch(() => {});
    } else {
      // Fallback: Copy and open WhatsApp
      handleCopy();
      const text = encodeURIComponent(receipt.formattedReceiptText);
      window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(30, 40, 36, 0.65)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      zIndex: 100,
      backdropFilter: 'blur(3px)'
    }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        maxWidth: '460px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--color-border)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header with Close */}
        <div style={{
          padding: '14px 18px',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: 'var(--color-bg)'
        }}>
          <h3 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--color-primary-dark)' }}>
            {t('receipt')}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-muted)',
              padding: '4px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Printable Traditional Ledger Bill Card */}
        <div id="printable-receipt" style={{ padding: '24px', backgroundColor: '#FFFEFA' }}>
          <div style={{
            border: '2px dashed var(--color-border)',
            padding: '20px',
            borderRadius: 'var(--radius-sm)',
            fontFamily: 'Courier New, monospace',
            fontSize: '0.88rem',
            lineHeight: 1.45,
            color: '#1a1a1a'
          }}>
            {/* Store Banner */}
            <div style={{ textAlign: 'center', marginBottom: '14px' }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>
                {receipt.shopName || "BOLI SMART KHATA"}
              </div>
              {receipt.ownerName && (
                <div style={{ fontSize: '0.78rem', color: '#555' }}>
                  Prop: {receipt.ownerName}
                </div>
              )}
              {receipt.shopMobile && (
                <div style={{ fontSize: '0.78rem', color: '#555' }}>
                  Ph: {receipt.shopMobile}
                </div>
              )}
              <div style={{ borderBottom: '1px dashed #aaa', margin: '10px 0' }} />
            </div>

            {/* Meta */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '0.8rem' }}>
              <span>Bill No: <b>{receipt.receiptNumber}</b></span>
              <span>{receipt.dateTime ? new Date(receipt.dateTime).toLocaleDateString() : ''}</span>
            </div>
            <div style={{ marginBottom: '12px', fontSize: '0.85rem' }}>
              Customer: <b>{receipt.customerName}</b> {receipt.customerMobile ? `(${receipt.customerMobile})` : ''}
            </div>

            {/* Items Table */}
            {receipt.items && receipt.items.length > 0 && (
              <>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '12px', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #999', textAlign: 'left' }}>
                      <th style={{ padding: '4px 0' }}>{t('item')}</th>
                      <th style={{ textAlign: 'right' }}>{t('quantity')}</th>
                      <th style={{ textAlign: 'right' }}>{t('rate')}</th>
                      <th style={{ textAlign: 'right' }}>{t('total')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipt.items.map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px dashed #ddd' }}>
                        <td style={{ padding: '6px 0' }}>{it.productName}</td>
                        <td style={{ textAlign: 'right' }}>{it.quantity} {it.unitDisplayName || it.unit}</td>
                        <td style={{ textAlign: 'right' }}>₹{it.unitPrice}</td>
                        <td style={{ textAlign: 'right', fontWeight: 'bold' }}>₹{it.lineTotal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            {/* Financial Summary */}
            <div style={{ borderTop: '1px solid #777', paddingTop: '8px', marginTop: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span>Transaction Amount:</span>
                <span style={{ fontWeight: 'bold' }}>₹{receipt.grandTotal || receipt.subtotal}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#555' }}>
                <span>{t('previousBalance')}:</span>
                <span>₹{receipt.previousBalance}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', fontWeight: 'bold', color: 'var(--color-primary)', borderTop: '1px dashed #aaa', paddingTop: '6px' }}>
                <span>{t('newBalance')}:</span>
                <span>₹{receipt.balanceAfter}</span>
              </div>
            </div>

            <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '0.75rem', color: '#666' }}>
              *** धन्यवाद — फिर मिलेंगे! ***
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{
          padding: '14px 20px',
          backgroundColor: 'var(--color-bg)',
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          gap: '10px',
          justifyContent: 'flex-end',
          borderRadius: '0 0 var(--radius-lg) var(--radius-lg)'
        }}>
          <button onClick={handlePrint} className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
            <Printer size={16} />
            <span>{t('printReceipt')}</span>
          </button>
          <button onClick={handleShare} className="btn btn-primary" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
            <Share2 size={16} />
            <span>{t('shareReceipt')}</span>
          </button>
          <button onClick={handleCopy} className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.85rem' }}>
            {copied ? <Check size={16} color="var(--color-success)" /> : <Copy size={16} />}
            <span>{copied ? "Copied!" : t('copyReceipt')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
