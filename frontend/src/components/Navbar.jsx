import React from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { Mic, Users, Package, History, LayoutDashboard, Settings, Volume2, VolumeX } from 'lucide-react';

export const Navbar = () => {
  const { lang, setLang, t, speechEnabled, setSpeechEnabled } = useLanguage();

  return (
    <header style={{
      backgroundColor: 'var(--color-surface)',
      borderBottom: '1px solid var(--color-border)',
      position: 'sticky',
      top: 0,
      zIndex: 40,
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '68px'
      }}>
        {/* Brand */}
        <NavLink to="/" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            backgroundColor: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            fontWeight: 'bold',
            fontSize: '1.25rem',
            boxShadow: '0 2px 6px rgba(36, 89, 75, 0.25)'
          }}>
            बो
          </div>
          <div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary-dark)', lineHeight: 1.1 }}>
              {t('appTitle')}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
              {t('appSubtitle')}
            </div>
          </div>
        </NavLink>

        {/* Desktop Navigation Links */}
        <nav style={{ display: 'none', gap: '8px' }} className="desktop-nav">
          <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} />
            <span>{t('navDashboard')}</span>
          </NavLink>
          <NavLink to="/voice" className={({ isActive }) => `nav-item voice-pill ${isActive ? 'active' : ''}`}>
            <Mic size={18} />
            <span>{t('navVoice')}</span>
          </NavLink>
          <NavLink to="/customers" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Users size={18} />
            <span>{t('navCustomers')}</span>
          </NavLink>
          <NavLink to="/products" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Package size={18} />
            <span>{t('navProducts')}</span>
          </NavLink>
          <NavLink to="/transactions" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <History size={18} />
            <span>{t('navTransactions')}</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Settings size={18} />
            <span>{t('navSettings')}</span>
          </NavLink>
        </nav>

        {/* Controls: Audio Toggle & Language Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            onClick={() => setSpeechEnabled(!speechEnabled)}
            title={speechEnabled ? "Voice feedback ON" : "Voice feedback MUTED"}
            style={{
              background: 'none',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: '8px',
              cursor: 'pointer',
              color: speechEnabled ? 'var(--color-primary)' : 'var(--color-text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {speechEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>

          <div style={{ display: 'flex', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <button
              onClick={() => setLang('en')}
              style={{
                padding: '6px 10px',
                border: 'none',
                background: lang === 'en' ? 'var(--color-primary)' : 'var(--color-surface)',
                color: lang === 'en' ? '#FFFFFF' : 'var(--color-text)',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              EN
            </button>
            <button
              onClick={() => setLang('hi')}
              style={{
                padding: '6px 10px',
                border: 'none',
                borderLeft: '1px solid var(--color-border)',
                borderRight: '1px solid var(--color-border)',
                background: lang === 'hi' ? 'var(--color-primary)' : 'var(--color-surface)',
                color: lang === 'hi' ? '#FFFFFF' : 'var(--color-text)',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              हिंदी
            </button>
            <button
              onClick={() => setLang('mr')}
              style={{
                padding: '6px 10px',
                border: 'none',
                background: lang === 'mr' ? 'var(--color-primary)' : 'var(--color-surface)',
                color: lang === 'mr' ? '#FFFFFF' : 'var(--color-text)',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              मराठी
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @media (min-width: 900px) {
          .desktop-nav {
            display: flex !important;
          }
        }
        .nav-item {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: var(--radius-md);
          font-size: 0.9rem;
          font-weight: 500;
          color: var(--color-text-muted);
          transition: all 0.15s ease;
        }
        .nav-item:hover {
          color: var(--color-primary);
          background-color: var(--color-primary-light);
        }
        .nav-item.active {
          color: var(--color-primary-dark);
          background-color: var(--color-primary-light);
          font-weight: 600;
        }
        .voice-pill {
          background-color: #FAF4EB;
          color: var(--color-accent) !important;
          border: 1px solid #ebd9c8;
        }
        .voice-pill.active {
          background-color: var(--color-accent) !important;
          color: #ffffff !important;
        }
      `}</style>
    </header>
  );
};
