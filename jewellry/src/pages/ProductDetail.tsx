import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import { motion } from 'motion/react';
import { ArrowLeft, ShoppingBag, CheckCircle2, ShieldCheck, Download, Video } from 'lucide-react';
import { Price } from '../components/CurrencyProvider';
import { useCart } from '../components/CartProvider';
import { AdSense } from '../components/AdSense';
import toast from 'react-hot-toast';

export const ProductDetail = () => {
  const { id } = useParams();
  const { cart, addToCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  const isInCart = cart.some(item => item.id === id);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart({
      id: product.id,
      name: product.name,
      price: product.discountPrice && product.discountPrice > 0 ? product.discountPrice : product.price,
      imageUrl: product.imageUrl,
      category: product.category
    });
    toast.success("Design added to your collection! Proceed to checkout.");
  };

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      try {
        const docRef = doc(db, 'products', id);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.id ? { id: snap.id, ...snap.data() } as Product : null;
          setProduct(data);
          if (data) setActiveImage(data.imageUrl);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-10 h-10 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        <span className="text-[10px] uppercase tracking-widest font-bold text-ink/30">Analyzing Model</span>
    </div>
  );

  if (!product) return (
    <div className="max-w-7xl mx-auto px-4 py-20 text-center">
      <h2 className="text-3xl font-serif mb-6">Design not found</h2>
      <Link to="/shop" className="gold-button">Back to Shop</Link>
    </div>
  );

  const images = product.imageUrls && product.imageUrls.length > 0 ? product.imageUrls : [product.imageUrl];

  return (
    <div className="max-w-7xl mx-auto px-4 py-20">
      <Link to="/shop" className="inline-flex items-center gap-2 text-[10px] uppercase font-bold tracking-widest mb-12 hover:text-gold transition-colors">
        <ArrowLeft className="w-3 h-3" /> Back to Shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
        {/* Gallery */}
        <div className="space-y-6">
          <motion.div 
             key={activeImage}
             initial={{ opacity: 0, scale: 0.98 }}
             animate={{ opacity: 1, scale: 1 }}
             className="aspect-[4/5] bg-ink/5 overflow-hidden"
          >
            {activeImage && activeImage.toLowerCase().includes('.mp4') ? (
              <video 
                src={activeImage} 
                className="w-full h-full object-cover"
                controls
                autoPlay
                muted
                loop
              />
            ) : (
              <img 
                src={activeImage || ''} 
                alt={product.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            )}
          </motion.div>

          {images.length > 1 && (
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {images.map((img, idx) => (
                <button 
                  key={idx}
                  onClick={() => setActiveImage(img)}
                  className={`w-20 h-20 shrink-0 border-2 transition-all ${activeImage === img ? 'border-gold' : 'border-ink/5 hover:border-gold/30'}`}
                >
                  {img && img.toLowerCase().includes('.mp4') ? (
                    <div className="w-full h-full bg-ink flex items-center justify-center">
                      <Video className="w-6 h-6 text-white/30" />
                    </div>
                  ) : img ? (
                    <img src={img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full bg-white/5 flex items-center justify-center text-[8px]">?</div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="space-y-12">
          <div>
            <span className="text-gold uppercase tracking-widest text-[10px] font-bold mb-4 block">{product.category}</span>
            <h1 className="text-5xl md:text-7xl font-serif mb-6 italic">{product.name}</h1>
            <div className="flex items-baseline gap-4 mb-6">
                {product.discountPrice && product.discountPrice > 0 ? (
                  <>
                    <span className="text-4xl font-sans font-light tracking-tighter text-red-600">
                      <Price pkrAmount={product.discountPrice} />
                    </span>
                    <span className="text-xl font-sans line-through text-ink/20">
                      <Price pkrAmount={product.price} />
                    </span>
                  </>
                ) : (
                  <div className="text-3xl font-sans font-light tracking-tighter">
                      <Price pkrAmount={product.price} />
                  </div>
                )}
            </div>
            {product.voucherCode && (
              <div className="inline-block bg-gold/10 border border-gold/20 px-4 py-2 rounded-sm mb-6">
                 <p className="text-[10px] uppercase font-bold tracking-widest text-gold italic">Special Offer</p>
                 <p className="text-sm font-sans">Use code <span className="font-bold border-b border-gold/50">{product.voucherCode}</span> for extra discount at checkout!</p>
              </div>
            )}
          </div>

          <div className="prose prose-sm prose-slate font-light leading-relaxed text-ink/70">
            <p>{product.description || "Premium quality jewelry design file. Optimized for 3D printing and precision casting. This digital package includes STL and 3DM file formats suitable for professional jewelry manufacturing."}</p>
          </div>

          <div className="space-y-4 pt-8 border-t border-ink/5">
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-ink/60 italic">
               <CheckCircle2 className="w-4 h-4 text-gold" /> Includes STL & 3DM Files
            </div>
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-ink/60 italic">
               <ShieldCheck className="w-4 h-4 text-gold" /> Production Ready Design
            </div>
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-ink/60 italic">
               <Download className="w-4 h-4 text-gold" /> Instant Digital Access
            </div>
          </div>

          <div className="pt-8 space-y-4">
             {isInCart ? (
                <Link 
                  to="/cart"
                  className="gold-button w-full py-5 flex items-center justify-center gap-3 bg-ink text-gold border-gold/50"
                >
                  <Download className="w-4 h-4" /> Go to Checkout
                </Link>
             ) : (
                <button 
                  onClick={handleAddToCart}
                  className="gold-button w-full py-5 flex items-center justify-center gap-3"
                >
                   <ShoppingBag className="w-4 h-4" /> Add to Cart
                </button>
             )}
             <p className="text-center text-[10px] uppercase font-bold tracking-[0.2em] text-ink/20 italic">
                Secure SSL Protected Transaction
             </p>
          </div>

          {/* Payment Guidance */}
          <div className="bg-gold-light/50 p-8 border border-gold/10 space-y-4">
             <h4 className="text-[10px] uppercase font-bold tracking-widest text-gold italic">Payment Instructions</h4>
             <p className="text-sm font-light text-ink/70 leading-relaxed">
                After placing your order, please transfer the total amount to:
             </p>
             <div className="grid grid-cols-2 gap-4 text-[10px] uppercase font-bold tracking-widest">
                <div>
                   <p className="text-ink/40 mb-1">Meezan Bank</p>
                   <p>16020111982704</p>
                </div>
                <div>
                   <p className="text-ink/40 mb-1">EasyPaisa</p>
                   <p>03360358645</p>
                </div>
                <div className="col-span-2 pt-2">
                   <p className="text-ink/40 mb-1">Account Holder</p>
                   <p>Muhammed Shariq Shaikh</p>
                </div>
             </div>
             <p className="text-[10px] font-bold text-ink/40 pt-2 italic">
                *Send screenshot of payment to WhatsApp for instant file delivery.
             </p>
          </div>
        </div>
      </div>

      <div className="mt-20 border-t border-ink/5 pt-10">
         <AdSense slot="XXXXXXXXXX" />
      </div>
    </div>
  );
}
