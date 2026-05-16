import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Hero = () => {
  return (
    <div className="relative min-h-[calc(100vh-80px)] flex items-center justify-center overflow-hidden py-20 px-4">
      {/* Background with a high-quality stock link */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center transition-transform duration-[20s] animate-subtle-zoom"
        style={{ 
          backgroundImage: 'url("https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=2070")',
          filter: 'brightness(0.5)'
        }}
      />
      
      <div className="relative z-10 text-center w-full max-w-5xl">
        <motion.div
           initial={{ opacity: 0, y: 40 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
           className="space-y-10"
        >
          <div>
            <span className="text-gold uppercase tracking-[0.4em] text-[10px] md:text-xs font-black mb-6 block drop-shadow-sm">
              Premium STL & 3DM Models
            </span>
            <h1 className="text-white text-5xl sm:text-6xl md:text-8xl lg:text-9xl font-serif leading-[0.9] tracking-tighter">
              Jewelry <br /> 
              <span className="italic font-light text-white/90">Design Mastery</span>
            </h1>
          </div>

          <p className="text-white/70 text-base md:text-xl font-light max-w-2xl mx-auto leading-relaxed">
            Download professional-grade jewelry designs optimized for 3D printing and casting. 
            Elevate your production with masterfully crafted assets.
          </p>

          <div className="flex flex-col sm:flex-row gap-5 justify-center items-center pt-10">
            <Link to="/shop" className="group relative bg-ink text-gold px-12 py-5 rounded-sm hover:-translate-y-1 transition-all duration-300 font-sans font-bold uppercase tracking-[0.2em] text-[10px] overflow-hidden flex items-center gap-3 shadow-2xl border border-gold/20">
              <span className="relative z-10 transition-colors group-hover:text-ink">Browse Designs</span>
              <ArrowRight className="w-4 h-4 relative z-10 transition-colors group-hover:text-ink group-hover:translate-x-1" />
              <div className="absolute inset-0 bg-gold translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </Link>
            <Link to="/custom" className="group px-12 py-5 border border-white/40 hover:border-gold hover:text-gold text-white backdrop-blur-md bg-white/5 hover:bg-gold/10 uppercase tracking-[0.2em] text-[10px] font-bold transition-all duration-300 rounded-sm shadow-2xl hover:-translate-y-1">
              Custom Quote
            </Link>
          </div>
        </motion.div>
      </div>

      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4">
        <span className="text-white/20 text-[8px] uppercase tracking-[0.3em] font-bold">Discover</span>
        <div className="w-px h-16 bg-gradient-to-b from-gold/50 to-transparent" />
      </div>
    </div>
  );
}
