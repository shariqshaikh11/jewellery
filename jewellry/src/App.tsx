/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './components/AuthProvider';
import { CurrencyProvider } from './components/CurrencyProvider';
import { CartProvider } from './components/CartProvider';
import { Navbar } from './components/Navbar';
import { Home } from './pages/Home';
import { Shop } from './pages/Shop';
import { CustomOrder } from './pages/CustomOrder';
import { AdminPanel } from './pages/Admin';
import { ProductDetail } from './pages/ProductDetail';
import { Cart } from './pages/Cart';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { Login } from './pages/Login';
import { Toaster } from 'react-hot-toast';

const ProtectedAdminRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isAdmin, loading } = useAuth();
  
  if (loading) {
    return <div className="min-h-screen bg-ink flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold" />
    </div>;
  }
  
  if (!user || !isAdmin) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <CartProvider>
          <Router>
          <div className="min-h-screen bg-paper flex flex-col">
            <Navbar />
          <main className="flex-grow pt-20">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/category/:id" element={<Shop />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/custom" element={<CustomOrder />} />
              <Route path="/login" element={<Login />} />
              <Route path="/profile" element={<Login />} />
              <Route 
                path="/admin/*" 
                element={
                  <ProtectedAdminRoute>
                    <AdminPanel />
                  </ProtectedAdminRoute>
                } 
              />
              {/* Add more routes as needed */}
            </Routes>
          </main>
          <footer className="bg-ink text-white/60 py-20 px-4 border-t border-white/5">
            <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
              <div className="col-span-1 md:col-span-2">
                <h3 className="text-2xl font-serif text-white mb-6">SR-JEWEL <span className="text-gold italic">DESIGN</span></h3>
                <p className="max-w-md leading-relaxed">
                  The ultimate destination for premium jewelry designs and STL/3DM files. Elevate your jewelry business with our masterfully crafted 3D models.
                </p>
              </div>
              <div>
                <h4 className="text-white font-semibold uppercase tracking-widest text-xs mb-6">Payment Info</h4>
                <div className="space-y-4 text-sm">
                  <p><span className="text-gold">Meezan Bank:</span> 16020111982704</p>
                  <p><span className="text-gold">EasyPaisa:</span> 03360358645</p>
                  <p><span className="text-gold">Owner:</span> Muhammed Shariq Shaikh</p>
                </div>
              </div>
              <div>
                <h4 className="text-white font-semibold uppercase tracking-widest text-xs mb-6">Quick Links</h4>
                <ul className="space-y-4 text-sm">
                  <li><Link to="/shop" className="hover:text-gold transition-colors">Digital Shop</Link></li>
                  <li><Link to="/about" className="hover:text-gold transition-colors">About Our Studio</Link></li>
                  <li><Link to="/contact" className="hover:text-gold transition-colors">Contact Support</Link></li>
                  <li><Link to="/custom" className="hover:text-gold transition-colors">Inquiry Form</Link></li>
                  <li><Link to="/admin" className="hover:text-gold transition-colors">Admin Dashboard</Link></li>
                  <li><a href="https://wa.me/923360358645" target="_blank" rel="noreferrer" className="hover:text-gold transition-colors">WhatsApp Support</a></li>
                </ul>
              </div>
            </div>
            <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-white/5 text-center text-xs tracking-widest">
              © {new Date().getFullYear()} SR-JEWEL DESIGN. ALL RIGHTS RESERVED.
            </div>
          </footer>
        </div>
        <Toaster position="bottom-right" />
      </Router>
      </CartProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}

