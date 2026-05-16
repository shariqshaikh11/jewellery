import React from 'react';
import { motion } from 'motion/react';
import { Hero } from '../components/Hero';
import { ArrowRight, Star, ShoppingBag, Download, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdSense } from '../components/AdSense';

import islamicDesignImg from '../assets/images/regenerated_image_1778621971256.jpg';
import manRingImg from '../assets/images/regenerated_image_1778621968863.webp';
import halfSetImg from '../assets/images/regenerated_image_1778621972251.png';

const categories = [
  { name: 'Rings', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&q=80&w=800' },
  { name: 'Pendants', image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&q=80&w=800' },
  { name: 'Earrings', image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&q=80&w=800' },
  { name: 'Islamic Designs', image: islamicDesignImg },
  { name: 'Custom Name', image: 'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&q=80&w=800' },
  { name: 'Man Ring', image: manRingImg },
  { name: 'Half-Set', image: halfSetImg },
];

const reviews = [
  { name: 'Ahmed Khan', rating: 5, comment: 'Exceptional file quality. The STL was perfect for casting. Highly recommended!', date: '2 days ago' },
  { name: 'Sara Malik', rating: 5, comment: 'Beautiful designs. The Islamic pendant model I bought was very detailed.', date: '1 week ago' },
  { name: 'Zain Shaikh', rating: 4, comment: 'Great service and fast delivery of files. The custom ring came out great.', date: '3 days ago' },
];

export const Home = () => {
  return (
    <div className="space-y-32 pb-32">
      <Hero />

      {/* Featured Collections */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
          <div>
            <span className="text-gold uppercase tracking-widest text-[10px] font-bold">Collections</span>
            <h2 className="text-4xl md:text-6xl mt-2 italic">Featured Categories</h2>
          </div>
          <Link to="/shop" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest border-b border-ink pb-1">
            View All <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
          {categories.map((cat, idx) => (
            <Link 
              key={cat.name} 
              to={`/shop?category=${cat.name}`}
              className="block"
            >
              <motion.div 
                 initial={{ opacity: 0, scale: 0.9 }}
                 whileInView={{ opacity: 1, scale: 1 }}
                 transition={{ delay: idx * 0.1 }}
                 viewport={{ once: true }}
                 className="relative group cursor-pointer aspect-[3/4] overflow-hidden bg-ink"
              >
                <img 
                  src={cat.image} 
                  className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:scale-110 group-hover:opacity-50 transition-all duration-700" 
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 flex flex-col justify-end h-1/2 bg-gradient-to-t from-ink text-white">
                  <span className="text-[10px] uppercase tracking-widest font-medium text-gold mb-1 opacity-0 group-hover:opacity-100 transition-opacity">Explore</span>
                  <h3 className="text-lg font-serif">{cat.name}</h3>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      </section>

      {/* Inline Advertisement */}
      <div className="max-w-7xl mx-auto px-4">
         <AdSense slot="XXXXXXXXXX" />
      </div>

      {/* Features Grid */}
      <section className="bg-ink text-white py-32 px-4 overflow-hidden relative">
         <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gold opacity-10 rounded-full blur-[100px] translate-x-1/2 -translate-y-1/2" />
         <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-20">
            <div className="space-y-6">
                <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center text-gold">
                    <Download className="w-5 h-5" />
                </div>
                <h3 className="text-2xl font-serif">Instant Delivery</h3>
                <p className="text-white/60 leading-relaxed font-light">
                    Receive your STL and 3DM files immediately after payment confirmation. Start your manufacturing process without any delay.
                </p>
            </div>
            <div className="space-y-6">
                <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center text-gold">
                    <ShoppingBag className="w-5 h-5" />
                </div>
                <h3 className="text-2xl font-serif">Master Designs</h3>
                <p className="text-white/60 leading-relaxed font-light">
                    Our designs are created by expert jewelry designers with production in mind. High detail, optimized for casting.
                </p>
            </div>
            <div className="space-y-6">
                <div className="w-12 h-12 rounded-full border border-gold/30 flex items-center justify-center text-gold">
                    <Clock className="w-5 h-5" />
                </div>
                <h3 className="text-2xl font-serif">24/7 Support</h3>
                <p className="text-white/60 leading-relaxed font-light">
                    Questions about a file? Need custom sizing? Our WhatsApp support is available to assist you with any technical needs.
                </p>
            </div>
         </div>
      </section>

      {/* Reviews Section */}
      <section className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <span className="text-gold uppercase tracking-widest text-[10px] font-bold">Feedback</span>
            <h2 className="text-4xl md:text-6xl mt-2 italic">Client Experiences</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {reviews.map((review, idx) => (
               <motion.div 
                 key={review.name}
                 initial={{ opacity: 0, y: 20 }}
                 whileInView={{ opacity: 1, y: 0 }}
                 transition={{ delay: idx * 0.2 }}
                 viewport={{ once: true }}
                 className="p-10 border border-ink/5 bg-white/50 relative"
               >
                 <div className="flex gap-1 mb-6">
                    {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'text-gold fill-gold' : 'text-ink/10'}`} />
                    ))}
                 </div>
                 <p className="text-lg italic text-ink/80 mb-8 font-serif leading-relaxed">"{review.comment}"</p>
                 <div className="flex justify-between items-center text-[10px] uppercase tracking-widest font-bold">
                    <span>{review.name}</span>
                    <span className="text-ink/30 italic">{review.date}</span>
                 </div>
               </motion.div>
            ))}
          </div>
      </section>

      {/* CTA Section */}
      <section className="max-w-7xl mx-auto px-4">
         <div className="bg-gold-light p-12 md:p-24 flex flex-col items-center text-center relative overflow-hidden">
             <div className="absolute bottom-0 right-0 w-64 h-64 border border-gold opacity-10 rounded-full translate-x-1/2 translate-y-1/2" />
             <div className="relative z-10 space-y-8">
                <h2 className="text-4xl md:text-6xl font-serif">Scale Your Business <br /> <span className="italic">with Digital Assets</span></h2>
                <p className="max-w-xl mx-auto text-ink/60">
                    Join hundreds of jewelers who trust SR-Jewel Design for their production-ready 3D models.
                </p>
                <Link to="/shop" className="group relative bg-ink text-white px-12 py-5 rounded-sm hover:-translate-y-1 transition-all duration-300 font-sans font-bold uppercase tracking-[0.2em] text-[10px] overflow-hidden flex items-center justify-center gap-3 shadow-xl inline-flex w-full sm:w-auto">
                   <span className="relative z-10 text-gold">Shop the Collection</span>
                   <ArrowRight className="w-4 h-4 relative z-10 text-gold group-hover:translate-x-1 transition-transform" />
                   <div className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                </Link>
             </div>
         </div>
      </section>
    </div>
  );
}
