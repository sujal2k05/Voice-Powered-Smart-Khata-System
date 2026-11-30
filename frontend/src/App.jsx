import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/Navbar';
import { MobileNav } from './components/MobileNav';
import { Dashboard } from './pages/Dashboard';
import { VoiceKhata } from './pages/VoiceKhata';
import { Customers } from './pages/Customers';
import { Products } from './pages/Products';
import { Transactions } from './pages/Transactions';
import { Settings } from './pages/Settings';

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Navbar />
          <main className="app-main-content" style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/voice" element={<VoiceKhata />} />
              <Route path="/customers" element={<Customers />} />
              <Route path="/products" element={<Products />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
          <MobileNav />
        </div>
      </BrowserRouter>
    </LanguageProvider>
  );
}
