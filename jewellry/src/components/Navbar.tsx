import React from 'react';
import { ShoppingCart, Menu, X, User, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { useCart } from './CartProvider';
import { motion, AnimatePresence } from 'motion/react';

export const Navbar = () => {
  const { user, isAdmin } = useAuth();
  const { cartCount } = useCart();
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <nav className="fixed top-0 w-full z-50 bg-paper/90 backdrop-blur-xl border-b border-ink/5 shadow-sm transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex justify-between h-20 items-center">
          <div className="flex items-center">
            <Link to="/" className="group flex flex-col items-start leading-none">
              <span className="text-2xl font-serif tracking-tighter group-hover:text-gold transition-colors">SR-JEWEL</span>
              <span className="text-[10px] text-gold italic font-bold tracking-[0.2em] -mt-1 ml-0.5">DESIGN</span>
            </Link>
          </div>
          
          <div className="hidden md:flex items-center space-x-10 text-[11px] font-bold uppercase tracking-widest text-ink/80">
            <Link to="/shop" className="hover:text-gold transition-colors relative after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:w-0 after:h-[1px] after:bg-gold after:transition-all hover:after:w-full">Shop</Link>
            <Link to="/custom" className="hover:text-gold transition-colors relative after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:w-0 after:h-[1px] after:bg-gold after:transition-all hover:after:w-full">Custom Order</Link>
            <Link to="/about" className="hover:text-gold transition-colors relative after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:w-0 after:h-[1px] after:bg-gold after:transition-all hover:after:w-full">About</Link>
            <Link to="/contact" className="hover:text-gold transition-colors relative after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:w-0 after:h-[1px] after:bg-gold after:transition-all hover:after:w-full">Contact</Link>
            {isAdmin && <Link to="/admin" className="px-4 py-1.5 bg-gold/10 text-gold border border-gold/20 hover:bg-gold hover:text-white transition-all rounded-sm flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Admin
            </Link>}
            <div className="flex items-center gap-6 pl-4 border-l border-ink/10">
              <Link to="/cart" className="relative group p-1 hover:text-gold transition-colors">
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-ink text-gold text-[9px] w-4 h-4 flex items-center justify-center rounded-full font-bold">
                    {cartCount}
                  </span>
                )}
              </Link>
              <Link to={user ? "/profile" : "/login"} className="p-1 hover:text-gold transition-colors">
                <User className="w-5 h-5" />
              </Link>
            </div>
          </div>

          <div className="md:hidden flex items-center space-x-4">
             <Link to="/cart" className="relative p-1">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-ink text-gold text-[8px] w-3.5 h-3.5 flex items-center justify-center rounded-full font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
            <button onClick={() => setIsOpen(!isOpen)}>
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-paper border-t border-ink/5 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-4 text-sm font-semibold uppercase tracking-widest flex flex-col">
              <Link to="/shop" onClick={() => setIsOpen(false)}>Shop</Link>
              <Link to="/custom" onClick={() => setIsOpen(false)}>Custom Order</Link>
              <Link to="/about" onClick={() => setIsOpen(false)}>About Us</Link>
              <Link to="/contact" onClick={() => setIsOpen(false)}>Contact</Link>
              {isAdmin && <Link to="/admin" className="text-gold" onClick={() => setIsOpen(false)}>Admin Panel</Link>}
              <Link to="/profile" onClick={() => setIsOpen(false)}>Profile</Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
