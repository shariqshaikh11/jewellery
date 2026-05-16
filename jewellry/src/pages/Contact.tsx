import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Phone, MapPin, Send, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

export const Contact = () => {
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      toast.success("Thank you for your message. We will respond within 24 hours.");
      (e.target as HTMLFormElement).reset();
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-paper">
      {/* Header */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <MessageSquare className="w-8 h-8 text-gold" />
          </motion.div>
          <h1 className="text-5xl md:text-7xl font-serif italic text-ink">Connect With Us</h1>
          <p className="text-ink/50 max-w-2xl mx-auto uppercase tracking-widest text-[10px] font-bold">
            Project Inquiries • Technical Support • Custom Design Requests
          </p>
        </div>
      </section>

      <section className="pb-32 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white border border-ink/5 shadow-2xl flex flex-col md:flex-row overflow-hidden">
            
            {/* Contact Info */}
            <div className="w-full md:w-2/5 shrink-0 bg-ink text-gold p-12 space-y-12">
              <div>
                <h3 className="text-2xl font-serif mb-8">Contact Information</h3>
                <div className="space-y-8">
                  <ContactItem 
                    icon={<Phone className="w-5 h-5" />} 
                    label="Phone / WhatsApp" 
                    value="+92 336 0358645" 
                    link="https://wa.me/923360358645"
                  />
                  <ContactItem 
                    icon={<Mail className="w-5 h-5" />} 
                    label="Email Address" 
                    value="shariqshaikh517@gmail.com" 
                    link="mailto:shariqshaikh517@gmail.com"
                  />
                  <ContactItem 
                    icon={<MapPin className="w-5 h-5" />} 
                    label="Studio Location" 
                    value="Karachi, Pakistan" 
                  />
                </div>
              </div>

              <div className="pt-12 border-t border-gold/10">
                <h4 className="text-[10px] uppercase font-bold tracking-[0.3em] mb-6 opacity-50">Business Hours</h4>
                <div className="space-y-2 text-sm italic">
                  <div className="flex justify-between">
                    <span>Mon - Sat</span>
                    <span>10:00 AM - 08:00 PM</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sunday</span>
                    <span>Closed</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="flex-grow p-12 bg-white">
              <form onSubmit={handleSubmit} className="space-y-8 max-w-2xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40">Full Name</label>
                    <input 
                      required
                      type="text" 
                      className="w-full bg-paper border-b border-ink/10 py-3 focus:border-gold outline-none transition-colors font-serif italic text-lg"
                      placeholder="e.g. Julian Anderson"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40">Email Address</label>
                    <input 
                      required
                      type="email" 
                      className="w-full bg-paper border-b border-ink/10 py-3 focus:border-gold outline-none transition-colors font-serif italic text-lg"
                      placeholder="julian@example.com"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40">Subject</label>
                  <select className="w-full bg-paper border-b border-ink/10 py-3 focus:border-gold outline-none transition-colors font-serif italic text-lg">
                    <option>General Inquiry</option>
                    <option>Custom Jewelry Quote</option>
                    <option>Technical Support (Files)</option>
                    <option>Partnership Proposal</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40">Message</label>
                  <textarea 
                    required
                    rows={5}
                    className="w-full bg-paper border-b border-ink/10 py-3 focus:border-gold outline-none transition-colors font-sans text-sm leading-relaxed"
                    placeholder="Tell us about your project or inquiry..."
                  ></textarea>
                </div>

                <button 
                  disabled={loading}
                  className="gold-button w-full md:w-auto px-12 py-5 flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {loading ? "Sending..." : (
                    <>Send Message <Send className="w-4 h-4" /></>
                  )}
                </button>
              </form>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
};

const ContactItem = ({ icon, label, value, link }: { icon: React.ReactNode, label: string, value: string, link?: string }) => (
  <div className="flex gap-6 group">
    <div className="w-12 h-12 border border-gold/20 flex items-center justify-center shrink-0 group-hover:bg-gold group-hover:text-ink transition-all">
      {icon}
    </div>
    <div>
      <p className="text-[9px] uppercase font-bold tracking-widest text-gold/50 mb-1">{label}</p>
      {link ? (
        <a href={link} target="_blank" rel="noreferrer" className="text-lg font-serif hover:translate-x-2 transition-transform inline-block underline decoration-gold/30 underline-offset-8 decoration-1">
          {value}
        </a>
      ) : (
        <p className="text-lg font-serif">{value}</p>
      )}
    </div>
  </div>
);
