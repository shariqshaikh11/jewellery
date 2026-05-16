import React, { useState, useEffect } from 'react';
import { collection, query, where, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Filter, Search } from 'lucide-react';
import { Price } from '../components/CurrencyProvider';
import { useCart } from '../components/CartProvider';
import { AdSense } from '../components/AdSense';
import toast from 'react-hot-toast';

export const Shop = () => {
  const { cart, addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get('category');
  
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(categoryParam || 'All');

  const categories = ['All', 'Rings', 'Pendants', 'Earrings', 'Islamic Designs', 'Custom Name Jewelry', 'Man Ring', 'Half-Set'];

  useEffect(() => {
    if (categoryParam) {
      setActiveCategory(categoryParam);
    }
  }, [categoryParam]);

  useEffect(() => {
    setLoading(true);
    const q = activeCategory === 'All' 
      ? collection(db, 'products')
      : query(collection(db, 'products'), where('category', '==', activeCategory));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(fetched);
      setLoading(false);
    }, (err: any) => {
      console.error("Error fetching products:", err);
      setLoading(false);
      if (err.message?.includes('billing')) {
          toast.error("Cloud Firestore API requires billing to be enabled on this project.");
      }
    });

    return () => unsubscribe();
  }, [activeCategory]);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-20">
      <div className="flex flex-col md:flex-row justify-between items-center mb-16 gap-8">
        <div>
          <h1 className="text-5xl font-serif mb-4">Digital Shop</h1>
          <p className="text-ink/50 uppercase tracking-widest text-[10px] font-bold">Premium Jewelry STL & 3DM Files</p>
        </div>
        
        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`px-6 py-2 rounded-full border text-[10px] uppercase font-bold tracking-widest transition-all ${
                activeCategory === cat ? 'bg-ink text-white border-ink' : 'border-ink/10 hover:border-ink/30 text-ink/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-40 gap-4">
            <div className="w-10 h-10 border-2 border-gold border-t-transparent rounded-full animate-spin" />
            <span className="text-[10px] uppercase tracking-widest font-bold text-ink/30">Loading Inventory</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-16">
          {products.map((product, idx) => (
            <React.Fragment key={product.id}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="group"
              >
                <div className="block space-y-6">
                  <div className="aspect-[4/5] bg-ink/5 relative overflow-hidden">
                    {product.imageUrl && product.imageUrl.toLowerCase().includes('.mp4') ? (
                      <video 
                        src={product.imageUrl} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        muted loop playsInline onMouseOver={e => e.currentTarget.play()} onMouseOut={e => e.currentTarget.pause()}
                      />
                    ) : product.imageUrl ? (
                      <img 
                        src={product.imageUrl} 
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full bg-ink/10 flex items-center justify-center text-[10px] uppercase font-bold text-ink/20">No Preview</div>
                    )}
                    <div className="absolute top-4 left-4">
                      {product.isNewArrival && (
                        <span className="bg-gold text-white text-[9px] font-bold uppercase py-1 px-3 tracking-[0.2em]">New</span>
                      )}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-500 bg-ink p-2 flex gap-2">
                      <Link 
                        to={`/product/${product.id}`}
                        className="flex-grow bg-white/10 text-white py-3 text-[9px] uppercase tracking-widest font-bold text-center hover:bg-gold/20 transition-all border border-white/10"
                      >
                        Details
                      </Link>
                      <button 
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          addToCart({
                            id: product.id,
                            name: product.name,
                            price: product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price,
                            imageUrl: product.imageUrl,
                            category: product.category
                          });
                          toast.success(`"${product.name}" added to collection`);
                        }}
                        className="flex-grow bg-gold text-white py-3 text-[9px] uppercase tracking-widest font-bold hover:bg-gold/90 transition-all"
                      >
                        Add To Cart
                      </button>
                    </div>
                  </div>
                  <Link to={`/product/${product.id}`} className="space-y-1 block">
                    <div className="flex justify-between items-end">
                      <span className="text-[10px] uppercase tracking-widest text-ink/40 font-bold">{product.category}</span>
                      <div className="text-right">
                        {product.discountPrice && product.discountPrice > 0 ? (
                          <div className="flex flex-col items-end">
                            <span className="text-[10px] line-through text-ink/30"><Price pkrAmount={product.price} /></span>
                            <span className="text-sm font-medium tracking-tight text-red-600"><Price pkrAmount={product.discountPrice} /></span>
                          </div>
                        ) : (
                          <span className="text-sm font-medium tracking-tight"><Price pkrAmount={product.price} /></span>
                        )}
                      </div>
                    </div>
                    <h3 className="text-xl font-serif text-ink group-hover:text-gold transition-colors">{product.name}</h3>
                  </Link>
                </div>
              </motion.div>
              {/* Insert ad every 8 products for variety */}
              {(idx + 1) % 8 === 0 && (
                <div className="col-span-full border-y border-ink/5 my-10 bg-paper/50">
                  <AdSense slot="XXXXXXXXXX" />
                </div>
              )}
            </React.Fragment>
          ))}
          
          {products.length === 0 && (
            <div className="col-span-full py-40 text-center border border-dashed border-ink/10">
              <h3 className="text-2xl font-light italic text-ink/30">No products found in this category.</h3>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
