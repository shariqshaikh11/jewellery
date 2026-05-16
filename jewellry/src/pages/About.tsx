import React from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, Award, Heart, Users } from 'lucide-react';

export const About = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative py-32 overflow-hidden bg-ink text-gold">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80')] bg-cover bg-center mix-blend-overlay"></div>
        </div>
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[10px] uppercase tracking-[0.4em] font-black mb-6"
          >
            The Legacy of SR-JEWEL
          </motion.p>
          <motion.h1 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-serif italic mb-8"
          >
            Crafting Digital <br /> Excellence
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="max-w-2xl mx-auto text-gold/60 text-lg font-light leading-relaxed"
          >
            We are a premier jewelry design house specializing in high-precision 3D modeling for the global jewelry industry.
          </motion.p>
        </div>
      </section>

      {/* Philosophy */}
      <section className="py-24 bg-paper">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <h2 className="text-4xl md:text-5xl font-serif">Bridging the gap between Art and Technology.</h2>
              <p className="text-ink/70 leading-relaxed text-lg">
                Founded by Muhammed Shariq Shaikh, SR-JEWEL DESIGN was born from a passion for intricate craftsmanship and a vision to empower jewelry makers worldwide. We understand that every jewel tells a story, and its digital blueprint must be perfect.
              </p>
              <p className="text-ink/70 leading-relaxed">
                Our designs are more than just models; they are production-ready STL and 3DM files optimized for 3D printing and casting, ensuring that the physical piece matches the digital vision flawlessly.
              </p>
              <div className="pt-6 grid grid-cols-2 gap-10">
                <div>
                  <h4 className="text-3xl font-serif text-gold mb-1">500+</h4>
                  <p className="text-[10px] uppercase font-bold tracking-widest text-ink/30">Master Designs</p>
                </div>
                <div>
                  <h4 className="text-3xl font-serif text-gold mb-1">Global</h4>
                  <p className="text-[10px] uppercase font-bold tracking-widest text-ink/30">Global Reach</p>
                </div>
              </div>
            </motion.div>
            <div className="relative">
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="aspect-[4/5] bg-ink/5 overflow-hidden"
              >
                <img 
                  src="https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&q=80" 
                  alt="Jewelry Design Process" 
                  className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-1000"
                />
              </motion.div>
              <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-gold flex items-center justify-center p-8 text-ink">
                <p className="text-xs uppercase font-black tracking-[0.2em] leading-loose text-center">Quality Without Compromise</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 bg-ink text-paper">
        <div className="max-w-7xl mx-auto px-4 text-center mb-20">
          <h2 className="text-4xl font-serif italic mb-4">Our Core Values</h2>
          <div className="w-20 h-px bg-gold mx-auto opacity-30"></div>
        </div>
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-4 gap-12">
          <ValueCard 
            icon={<ShieldCheck className="w-6 h-6" />}
            title="Precision"
            description="Every micron matters. Our files are engineered for zero-error production."
          />
          <ValueCard 
            icon={<Award className="w-6 h-6" />}
            title="Excellence"
            description="We set the benchmark for digital jewelry artistry in the modern age."
          />
          <ValueCard 
            icon={<Heart className="w-6 h-6" />}
            title="Passion"
            description="Jewelry is emotional. We pour our soul into every curve and setting."
          />
          <ValueCard 
            icon={<Users className="w-6 h-6" />}
            title="Support"
            description="Your success is ours. We provide technical guidance for every file."
          />
        </div>
      </section>
    </div>
  );
};

const ValueCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
  <div className="space-y-6 text-center">
    <div className="w-16 h-16 rounded-full border border-gold/30 flex items-center justify-center mx-auto text-gold mb-8 group-hover:bg-gold group-hover:text-ink transition-all">
      {icon}
    </div>
    <h3 className="text-xl font-serif italic text-gold">{title}</h3>
    <p className="text-sm font-light text-paper/60 leading-relaxed">{description}</p>
  </div>
);
