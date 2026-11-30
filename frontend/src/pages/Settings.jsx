import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { shopService } from '../services/shopService';
import { Settings as SettingsIcon, Store, Globe, Volume2, CheckCircle2, ShieldCheck, Database } from 'lucide-react';

export const Settings = () => {
  const { lang, setLang, t, speechEnabled, setSpeechEnabled, speak } = useLanguage();

  const [shopName, setShopName] = useState('Boli Kirana & General Store');
  const [ownerName, setOwnerName] = useState('Sujal');
  const [mobile, setMobile] = useState('9876543210');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const profile = await shopService.getProfile();
        if (profile) {
          setShopName(profile.shopName || '');
          setOwnerName(profile.ownerName || '');
          setMobile(profile.mobile || '');
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await shopService.updateProfile({
        shopName,
        ownerName,
        mobile,
        preferredLanguage: lang
      });
      setSavedSuccess(true);
      speak(lang === 'hi' ? "सेटिंग्स सुरक्षित हो गई हैं" : "Settings saved successfully");
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      alert("Failed to save settings");
    } finally {
      setLoading(false);
    }
  };

  const handleTestVoice = () => {
    const testPhrase = lang === 'hi' 
      ? "नमस्ते! बोली स्मार्ट खाता आपकी सेवा में तैयार है।"
      : lang === 'mr'
      ? "नमस्कार! बोली स्मार्ट खातावही आपल्या सेवेसाठी सज्ज आहे."
      : "Hello! Boli Smart Khata is ready to assist your shop.";
    speak(testPhrase);
  };

  return (
    <div className="container" style={{ padding: '24px 16px', maxWidth: '680px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.6rem', color: 'var(--color-primary-dark)' }}>
          {t('settingsTitle')}
        </h1>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.88rem' }}>
          Configure your shop identity, language preference & voice feedback
        </p>
      </div>

      {savedSuccess && (
        <div style={{
          backgroundColor: 'var(--color-success-light)',
          border: '1px solid #c2e2ce',
          color: 'var(--color-success)',
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.9rem'
        }}>
          <CheckCircle2 size={18} />
          <span>{t('settingsSaved')}</span>
        </div>
      )}

      {/* Shop Information Form */}
      <form onSubmit={handleSave} className="card" style={{ backgroundColor: '#FFFFFF', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', borderBottom: '1px solid var(--color-border)', paddingBottom: '10px' }}>
          <Store size={20} color="var(--color-primary)" />
          <h2 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--color-primary-dark)' }}>
            Shop Identity
          </h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
              {t('shopName')} *
            </label>
            <input
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Boli Kirana & General Store"
              style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                {t('ownerName')}
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Sujal"
                style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
                {t('shopMobile')}
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. 9876543210"
                style={{ width: '100%', padding: '10px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)', fontSize: '0.95rem' }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-muted)', display: 'block', marginBottom: '4px' }}>
              {t('preferredLanguage')}
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              {['en', 'hi', 'mr'].map((code) => (
                <button
                  type="button"
                  key={code}
                  onClick={() => setLang(code)}
                  style={{
                    flex: 1,
                    padding: '10px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    background: lang === code ? 'var(--color-primary)' : 'var(--color-surface)',
                    color: lang === code ? '#FFFFFF' : 'var(--color-text)',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {code === 'en' ? 'English' : code === 'hi' ? 'हिंदी (Hindi)' : 'मराठी (Marathi)'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: '10px 24px' }}>
              {loading ? "Saving..." : t('saveSettings')}
            </button>
          </div>
        </div>
      </form>

      {/* Voice & Speech Preferences */}
      <div className="card" style={{ backgroundColor: '#FFFFFF', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', borderBottom: '1px solid var(--color-border)', paddingBottom: '10px' }}>
          <Volume2 size={20} color="var(--color-primary)" />
          <h2 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--color-primary-dark)' }}>
            Voice Feedback & Speech
          </h2>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>Spoken Voice Confirmation</div>
            <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              Boli speaks transaction summaries and confirmations aloud
            </div>
          </div>
          <button
            onClick={() => setSpeechEnabled(!speechEnabled)}
            className={`btn ${speechEnabled ? 'btn-success' : 'btn-secondary'}`}
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
          >
            {speechEnabled ? "Enabled" : "Muted"}
          </button>
        </div>

        <button
          onClick={handleTestVoice}
          className="btn btn-secondary"
          style={{ width: '100%', padding: '10px' }}
        >
          <Volume2 size={16} />
          <span>Test Audio Speech Output ({lang.toUpperCase()})</span>
        </button>
      </div>

      {/* System & Architecture Info */}
      <div className="card" style={{ backgroundColor: 'var(--color-bg)', border: '1px solid var(--color-border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Database size={18} color="var(--color-primary)" />
          <h3 style={{ fontSize: '0.95rem', margin: 0, color: 'var(--color-primary-dark)' }}>
            System Architecture
          </h3>
        </div>
        <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
          <div>• <b>Backend</b>: Spring Boot 3.3.4 (Java 21) running at <code>localhost:8080</code></div>
          <div>• <b>Database</b>: MySQL 8.0 on port 3307 (Database: <code>boli_db</code>)</div>
          <div>• <b>Voice Engine</b>: Web Speech Recognition API + Rule-Based Multilingual Parser</div>
          <div>• <b>Financial Precision</b>: BigDecimal scale 2 with price snapshotting</div>
        </div>
      </div>
    </div>
  );
};
