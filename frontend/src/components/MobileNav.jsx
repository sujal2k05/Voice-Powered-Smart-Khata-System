import React from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { LayoutDashboard, Users, Mic, Package, History } from 'lucide-react';

export const MobileNav = () => {
  const { t } = useLanguage();

  return (
    <nav style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'var(--color-surface)',
      borderTop: '1px solid var(--color-border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-around',
      height: '64px',
      zIndex: 50,
      boxShadow: '0 -2px 10px rgba(36, 89, 75, 0.08)'
    }} className="mobile-bottom-nav">
      <NavLink to="/" className={({ isActive }) => `mob-tab ${isActive ? 'active' : ''}`}>
        <LayoutDashboard size={20} />
        <span>{t('navDashboard')}</span>
      </NavLink>

      <NavLink to="/customers" className={({ isActive }) => `mob-tab ${isActive ? 'active' : ''}`}>
        <Users size={20} />
        <span>{t('navCustomers')}</span>
      </NavLink>

      {/* Prominent Center Voice Button */}
      <NavLink to="/voice" className="mob-voice-circle" title={t('navVoice')}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-accent)',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(201, 107, 67, 0.35)',
          marginTop: '-24px',
          border: '3px solid var(--color-surface)'
        }}>
          <Mic size={26} />
        </div>
        <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-accent)', marginTop: '2px' }}>
          {t('navVoice')}
        </span>
      </NavLink>

      <NavLink to="/products" className={({ isActive }) => `mob-tab ${isActive ? 'active' : ''}`}>
        <Package size={20} />
        <span>{t('navProducts')}</span>
      </NavLink>

      <NavLink to="/transactions" className={({ isActive }) => `mob-tab ${isActive ? 'active' : ''}`}>
        <History size={20} />
        <span>{t('navTransactions')}</span>
      </NavLink>

      <style>{`
        @media (min-width: 900px) {
          .mobile-bottom-nav {
            display: none !important;
          }
        }
        .mob-tab {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          color: var(--color-text-muted);
          font-size: 0.68rem;
          font-weight: 500;
          flex: 1;
          height: 100%;
          text-decoration: none;
        }
        .mob-tab.active {
          color: var(--color-primary-dark);
          font-weight: 700;
        }
        .mob-voice-circle {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          flex: 1;
          text-decoration: none;
        }
      `}</style>
    </nav>
  );
};
