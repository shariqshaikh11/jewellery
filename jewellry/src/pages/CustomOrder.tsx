import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Send, Image as ImageIcon, MessageSquare, Phone, FileText, Video, Paperclip, X } from 'lucide-react';
import { db, storage } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, limit, getDocs } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { handleFirestoreError, OperationType } from '../lib/error-handler';
import toast from 'react-hot-toast';

export const CustomOrder = () => {
  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    description: '',
  });
  const [attachments, setAttachments] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{[key: string]: number}>({});

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const [dbStatus, setDbStatus] = useState<'checking' | 'active' | 'error'>('checking');

  React.useEffect(() => {
    checkDbConnection();
  }, []);

  const checkDbConnection = async () => {
    try {
      await getDocs(query(collection(db, 'products'), limit(1)));
      setDbStatus('active');
    } catch (e) {
      setDbStatus('error');
    }
  };

  const uploadFile = async (file: File, toastId: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const sanitizedName = file.name.replace(/[^a-z0-9.]/gi, '_');
      const storageRef = ref(storage, `inquiries/${Date.now()}_${sanitizedName}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          toast.loading(`Uploading ${file.name}: ${progress}%`, { id: toastId });
        },
        (error) => reject(error),
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadURL);
          } catch (e) {
            reject(e);
          }
        }
      );
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setUploadProgress({});

    const toastId = toast.loading("Connecting to cloud...");

    try {
      // 1. Upload all attachments
      const attachmentUrls = await Promise.all(attachments.map(file => uploadFile(file, toastId)));
      
      toast.loading("Publishing inquiry...", { id: toastId });

      // 2. Save to Firestore
      await addDoc(collection(db, 'inquiries'), {
        name: formData.name,
        whatsapp: formData.whatsapp,
        description: formData.description,
        attachments: attachmentUrls, // Now storing URLs
        attachmentNames: attachments.map(f => f.name), // Also store names for display
        createdAt: serverTimestamp(),
        status: 'pending'
      });
      
      toast.success("Inquiry submitted! We'll contact you on WhatsApp.", { id: toastId });
      setFormData({ name: '', whatsapp: '', description: '' });
      setAttachments([]);
      
      const message = `Hello SR-Jewel Design, I'm interested in a custom jewelry design. %0A%0AName: ${formData.name}%0ADescription: ${formData.description}`;
      window.open(`https://wa.me/923360358645?text=${message}`, '_blank');
      
    } catch (err) {
      toast.dismiss(toastId);
      handleFirestoreError(err, OperationType.CREATE, 'inquiries');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
        <div className="space-y-12">
          <div>
            <span className="text-gold uppercase tracking-widest text-[10px] font-bold">Customization</span>
            <h1 className="text-5xl md:text-7xl font-serif mt-4 italic">Bespoke Jewelry <br /> Order System</h1>
          </div>
          
          <p className="text-lg text-ink/60 leading-relaxed font-light">
            Have a unique vision? We specialize in bringing custom ideas to life. Whether it's a sketch, a video description, or a technical PDF, our expert designers will create a production-ready STL/3DM file for you.
          </p>

          <div className="space-y-8">
            <div className="flex gap-6 items-start">
               <div className="w-12 h-12 rounded-full border border-gold/20 flex items-center justify-center shrink-0 text-gold">
                  <span className="font-serif">01</span>
               </div>
               <div>
                  <h4 className="font-bold uppercase tracking-widest text-xs mb-2">Submit Idea & Files</h4>
                  <p className="text-sm text-ink/60">Upload your sketches, reference videos, or requirement PDFs.</p>
               </div>
            </div>
            <div className="flex gap-6 items-start">
               <div className="w-12 h-12 rounded-full border border-gold/20 flex items-center justify-center shrink-0 text-gold">
                  <span className="font-serif">02</span>
               </div>
               <div>
                  <h4 className="font-bold uppercase tracking-widest text-xs mb-2">Technical Review</h4>
                  <p className="text-sm text-ink/60">Our designers analyze your attachments to provide an accurate quote.</p>
               </div>
            </div>
            <div className="flex gap-6 items-start">
               <div className="w-12 h-12 rounded-full border border-gold/20 flex items-center justify-center shrink-0 text-gold">
                  <span className="font-serif">03</span>
               </div>
               <div>
                  <h4 className="font-bold uppercase tracking-widest text-xs mb-2">Creation</h4>
                  <p className="text-sm text-ink/60">Bespoke 3D modeling tailored exactly to your provided specifications.</p>
               </div>
            </div>
          </div>
        </div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white p-10 md:p-16 border border-ink/5 relative"
        >
          <div className="absolute top-4 right-6 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${dbStatus === 'active' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : dbStatus === 'checking' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500 animate-ping'}`} />
            <span className={`text-[8px] uppercase font-bold tracking-widest ${dbStatus === 'active' ? 'text-green-500' : dbStatus === 'checking' ? 'text-yellow-500' : 'text-red-500'}`}>
                {dbStatus === 'active' ? 'DB Online' : dbStatus === 'checking' ? 'Connecting...' : 'DB Offline'}
            </span>
          </div>
          <h3 className="text-2xl font-serif mb-8 text-center italic">Inquiry Form</h3>
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40 ml-1">Your Name</label>
              <input 
                required
                type="text" 
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="w-full border-b border-ink/10 py-3 px-1 focus:border-gold outline-none transition-colors text-sm font-sans"
                placeholder="Ex. Muhammed Ali"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40 ml-1">WhatsApp Number</label>
              <input 
                required
                type="tel" 
                value={formData.whatsapp}
                onChange={e => setFormData({...formData, whatsapp: e.target.value})}
                className="w-full border-b border-ink/10 py-3 px-1 focus:border-gold outline-none transition-colors text-sm font-sans"
                placeholder="Ex. 0336 0000000"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40 ml-1">Design Description</label>
              <textarea 
                required
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                rows={3}
                className="w-full border-b border-ink/10 py-3 px-1 focus:border-gold outline-none resize-none transition-colors text-sm font-sans"
                placeholder="Describe what you want us to design..."
              />
            </div>

            <div className="space-y-4">
              <label className="text-[10px] uppercase font-bold tracking-widest text-ink/40 ml-1">Upload Attachments (Images, Videos, PDFs)</label>
              <div className="flex flex-wrap gap-4">
                <label className="cursor-pointer group">
                  <div className="w-14 h-14 border border-dashed border-ink/10 rounded-sm flex items-center justify-center group-hover:border-gold transition-colors">
                    <Paperclip className="w-5 h-5 text-ink/20 group-hover:text-gold" />
                  </div>
                  <input type="file" multiple className="hidden" onChange={handleFileChange} accept="image/*,video/*,.pdf" />
                </label>

                {attachments.map((file, idx) => (
                  <div key={idx} className="relative w-14 h-14 bg-paper border border-ink/5 flex items-center justify-center p-2 group">
                    {file.type.startsWith('image/') ? <ImageIcon className="w-4 h-4 text-gold" /> : 
                     file.type.startsWith('video/') ? <Video className="w-4 h-4 text-gold" /> : 
                     <FileText className="w-4 h-4 text-gold" />}
                    <button 
                      type="button"
                      onClick={() => removeAttachment(idx)}
                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                    <span className="absolute -bottom-4 left-0 right-0 text-[8px] truncate text-center opacity-40">{file.name}</span>
                  </div>
                ))}
              </div>
            </div>
            
            <button 
              disabled={loading}
              className="gold-button w-full py-5 flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {loading ? 'Submitting...' : 'Submit Inquiry'} <Send className="w-4 h-4" />
            </button>
            
            <div className="flex items-center gap-4 py-6">
                <div className="flex-grow h-px bg-ink/5" />
                <span className="text-[9px] uppercase font-bold tracking-[0.3em] text-ink/20">OR</span>
                <div className="flex-grow h-px bg-ink/5" />
            </div>

            <a 
              href="https://wa.me/923360358645" 
              target="_blank" 
              rel="noreferrer"
              className="w-full border border-[#25D366]/30 text-[#25D366] py-5 uppercase tracking-widest text-xs font-bold flex items-center justify-center gap-3 hover:bg-[#25D366]/5 transition-colors"
            >
              Message on WhatsApp
            </a>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
