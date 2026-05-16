import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, addDoc, deleteDoc, doc, updateDoc, serverTimestamp, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { useAuth } from '../components/AuthProvider';
import { Product, Inquiry, Order, Customer } from '../types';
import { Plus, Trash2, Edit, LayoutDashboard, Package, MessageSquare, LogOut, ExternalLink, X, Users, ShoppingCart, Paperclip, FileText, Video, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../lib/error-handler';
import toast from 'react-hot-toast';
import { motion } from 'motion/react';
import { Price } from '../components/CurrencyProvider';
import { Link } from 'react-router-dom';

export const AdminPanel = () => {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'inventory' | 'inquiries' | 'orders' | 'customers'>('inventory');
  const [products, setProducts] = useState<Product[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    description: '',
    price: 0,
    category: 'Rings',
    imageUrl: '',
    fileUrl: '',
    isNewArrival: false,
    isFeatured: false,
    discountPrice: 0,
    voucherCode: ''
  });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [modelFiles, setModelFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [dbStatus, setDbStatus] = useState<'checking' | 'active' | 'error'>('checking');

  useEffect(() => {
    if (!isAdmin) return;
    checkDbConnection();

    // Inventory Listener
    const qProducts = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      setProducts(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
    }, (err) => {
      console.error("Products listener failed:", err);
      // Fallback to basic query if index is missing
      getDocs(query(collection(db, 'products'))).then(snap => {
        setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
      });
    });

    // Inquiries Listener
    const qInquiries = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'));
    const unsubInquiries = onSnapshot(qInquiries, (snapshot) => {
      setInquiries(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Inquiry)));
    }, (err) => {
      console.error("Inquiries listener failed:", err);
      // Fallback: try without orderBy if index is missing or fields are missing
      const qInquiriesBasic = query(collection(db, 'inquiries'));
      getDocs(qInquiriesBasic).then(snap => {
        setInquiries(snap.docs.map(d => ({ id: d.id, ...d.data() } as Inquiry)));
      });
    });

    // Orders Listener
    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(qOrders, (snapshot) => {
      setOrders(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Order)));
    }, (err) => {
      console.error("Orders listener failed:", err);
    });

    // Customers Listener
    const qCustomers = query(collection(db, 'customers'), orderBy('createdAt', 'desc'));
    const unsubCustomers = onSnapshot(qCustomers, (snapshot) => {
      setCustomers(snapshot.docs.map(d => ({ uid: d.id, ...d.data() } as Customer)));
    }, (err) => {
      console.error("Customers listener failed:", err);
    });

    return () => {
      unsubProducts();
      unsubInquiries();
      unsubOrders();
      unsubCustomers();
    };
  }, [isAdmin]);

  const checkDbConnection = async () => {
    try {
      await getDocs(query(collection(db, 'products'), limit(1)));
      setDbStatus('active');
    } catch (e) {
      setDbStatus('error');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // For editing, we might not have new files if user just wants to update text/prices
    if (!isEditing && imageFiles.length === 0) {
      toast.error("Please upload at least one image or video for the product.");
      return;
    }

    setIsUploading(true);
    const toastId = toast.loading(isEditing ? "Updating product..." : "Validating files...");
    try {
      // 1. Validate File Sizes
      const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
      const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB
      const MAX_MODEL_SIZE = 500 * 1024 * 1024; // 500MB

      for (const file of imageFiles) {
        const limit = file.type.startsWith('video/') ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
        if (file.size > limit) {
          throw new Error(`File ${file.name} is too large. Max size is ${limit / (1024 * 1024)}MB`);
        }
      }
      for (const file of modelFiles) {
        if (file.size > MAX_MODEL_SIZE) {
          throw new Error(`Model file ${file.name} is too large. Max size is 500MB`);
        }
      }

      const allFiles = [...imageFiles, ...modelFiles];
      
      let imageUrls = editingProduct?.imageUrls || (editingProduct?.imageUrl ? [editingProduct.imageUrl] : []);
      let fileUrls = editingProduct?.fileUrls || (editingProduct?.fileUrl ? [editingProduct.fileUrl] : []);

      if (allFiles.length > 0) {
        toast.loading(`Uploading ${allFiles.length} new files...`, { id: toastId });

        const uploadWithProgress = (file: File, folder: string) => {
          return new Promise<string>((resolve, reject) => {
            const sanitizedName = file.name.replace(/[^a-z0-9.]/gi, '_');
            const storageRef = ref(storage, `${folder}/${Date.now()}_${sanitizedName}`);
            const uploadTask = uploadBytesResumable(storageRef, file);

            uploadTask.on('state_changed',
              (snapshot) => {
                const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
                toast.loading(`Uploading ${file.name}: ${progress}%`, { id: toastId });
              },
              (err) => {
                console.error(`Upload failed for ${file.name}:`, err);
                reject(err);
              },
              async () => {
                try {
                  const url = await getDownloadURL(uploadTask.snapshot.ref);
                  resolve(url);
                } catch (e) {
                  reject(e);
                }
              }
            );
          });
        };

        const [newImageUrls, newFileUrls] = await Promise.all([
          Promise.all(imageFiles.map(file => uploadWithProgress(file, 'products'))),
          Promise.all(modelFiles.map(file => uploadWithProgress(file, 'models')))
        ]);

        // If editing, decide whether to append or replace. Let's replace for now if new ones are uploaded for simplicity, 
        // or just append if the user intended to add more. 
        // Actually, let's replace if new files are uploaded to avoid confusion in this UI.
        if (newImageUrls.length > 0) imageUrls = newImageUrls;
        if (newFileUrls.length > 0) fileUrls = newFileUrls;
      }

      toast.loading(isEditing ? "Saving changes..." : "Publishing design to collection...", { id: toastId });
      
      const productData = {
        name: newProduct.name || 'Untitled Design',
        description: newProduct.description || '',
        price: Number(newProduct.price) || 0,
        category: newProduct.category || 'Rings',
        imageUrl: imageUrls[0] || '', 
        imageUrls: imageUrls,
        fileUrl: fileUrls[0] || '',
        fileUrls: fileUrls,
        isNewArrival: Boolean(newProduct.isNewArrival),
        isFeatured: Boolean(newProduct.isFeatured),
        discountPrice: Number(newProduct.discountPrice) || 0,
        voucherCode: newProduct.voucherCode || '',
        updatedAt: serverTimestamp(),
      };

      if (isEditing && editingProduct) {
        await updateDoc(doc(db, 'products', editingProduct.id), productData);
        toast.success("Product updated successfully!", { id: toastId });
      } else {
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: serverTimestamp()
        });
        toast.success("Product published successfully!", { id: toastId });
      }

      setShowAddModal(false);
      resetForm();
    } catch (err: any) {
      console.error("Operation Error:", err);
      toast.dismiss(toastId);
      // ... (rest of error handling is similar)
      console.error("Upload Error:", err);
      toast.dismiss(toastId);
      
      const errorMessage = err.message || String(err);
      const isStorageError = 
        err.code?.startsWith('storage/') || 
        errorMessage.includes('storage/') || 
        errorMessage.includes('Firebase Storage') ||
        errorMessage.includes('retry-limit-exceeded');

      if (isStorageError) {
        toast.error("File upload failed. Please check your storage quota or connection.");
      } else {
        // Show a readable toast to the user
        const displayMsg = errorMessage.includes('Missing or insufficient permissions') 
          ? "Permission Denied: You might not be authorized or data validation failed."
          : "Publication failed. Please try again.";
        toast.error(displayMsg);
        
        // Still call this so the system can diagnose if needed
        try {
          handleFirestoreError(err, OperationType.CREATE, 'products');
        } catch (e) {
          // Handled
        }
      }
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setIsEditing(false);
    setEditingProduct(null);
    setImageFiles([]);
    setModelFiles([]);
    setNewProduct({
      name: '',
      description: '',
      price: 0,
      category: 'Rings',
      imageUrl: '',
      fileUrl: '',
      isNewArrival: false,
      isFeatured: false,
      discountPrice: 0,
      voucherCode: ''
    });
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setIsEditing(true);
    setNewProduct({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      imageUrl: product.imageUrl,
      fileUrl: product.fileUrl,
      isNewArrival: product.isNewArrival,
      isFeatured: product.isFeatured,
      discountPrice: product.discountPrice,
      voucherCode: product.voucherCode
    });
    setShowAddModal(true);
  };

  if (authLoading) return <div className="py-40 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold mx-auto" /></div>;
  if (!user || !isAdmin) return (
     <div className="py-40 text-center space-y-6 flex flex-col items-center">
        <ShieldCheck className="w-16 h-16 text-gold mb-4" />
        <h2 className="text-3xl font-serif italic text-red-500">Access Denied</h2>
        <p className="text-sm font-bold uppercase tracking-widest text-ink/30 max-w-sm px-6">
          This portal is restricted to authorized personnel. 
          {user ? ` Account ${user.email} is not on the admin list.` : ' Please log in to continue.'}
        </p>
        <Link to="/login" className="gold-button px-10">Sign In as Admin</Link>
        <Link to="/" className="text-[10px] uppercase font-bold tracking-widest text-ink/40 hover:text-ink">Return to Home</Link>
     </div>
  );

  return (
    <div className="flex min-h-screen bg-ink">
      {/* Sidebar */}
      <aside className="w-64 border-r border-white/5 p-8 space-y-12 shrink-0">
        <div className="text-white text-xl font-serif">Admin <span className="text-gold italic">Hub</span></div>
        
        <nav className="space-y-4">
          <button 
            onClick={() => setActiveTab('inventory')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-[10px] uppercase font-bold tracking-widest transition-colors ${activeTab === 'inventory' ? 'bg-gold text-white' : 'text-white/40 hover:text-white'}`}
          >
            <Package className="w-4 h-4" /> Inventory
          </button>
          <button 
             onClick={() => setActiveTab('inquiries')}
             className={`w-full flex items-center gap-3 px-4 py-3 text-[10px] uppercase font-bold tracking-widest transition-colors ${activeTab === 'inquiries' ? 'bg-gold text-white' : 'text-white/40 hover:text-white'}`}
          >
            <MessageSquare className="w-4 h-4" /> Inquiries
          </button>
          <button 
             onClick={() => setActiveTab('orders')}
             className={`w-full flex items-center gap-3 px-4 py-3 text-[10px] uppercase font-bold tracking-widest transition-colors ${activeTab === 'orders' ? 'bg-gold text-white' : 'text-white/40 hover:text-white'}`}
          >
            <ShoppingCart className="w-4 h-4" /> Orders
          </button>
          <button 
             onClick={() => setActiveTab('customers')}
             className={`w-full flex items-center gap-3 px-4 py-3 text-[10px] uppercase font-bold tracking-widest transition-colors ${activeTab === 'customers' ? 'bg-gold text-white' : 'text-white/40 hover:text-white'}`}
          >
            <Users className="w-4 h-4" /> Customers
          </button>
        </nav>

        <div className="pt-12 border-t border-white/5 space-y-4">
            <div className="flex items-center justify-between px-4">
                <span className="text-[8px] uppercase font-bold tracking-widest text-white/20">DB Status</span>
                <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${dbStatus === 'active' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : dbStatus === 'checking' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500 animate-ping'}`} />
                    <span className={`text-[8px] uppercase font-bold tracking-widest ${dbStatus === 'active' ? 'text-green-500' : dbStatus === 'checking' ? 'text-yellow-500' : 'text-red-500'}`}>
                        {dbStatus === 'active' ? 'Operational' : dbStatus === 'checking' ? 'Checking...' : 'Disconnected'}
                    </span>
                </div>
            </div>
            
            <div className="px-4 space-y-2">
                <div className="flex justify-between text-[7px] uppercase font-bold tracking-tighter text-white/10">
                    <span>Storage Tier</span>
                    <span>Firebase Spark</span>
                </div>
                <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                    <div className="bg-gold h-full w-[12%]" />
                </div>
            </div>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-grow p-12 text-white overflow-y-auto">
        <div className="flex justify-between items-center mb-12">
            <h2 className="text-4xl font-serif italic uppercase tracking-tighter">
                {activeTab === 'inventory' ? 'Master Inventory' : 
                 activeTab === 'inquiries' ? 'Customer Inquiries' :
                 activeTab === 'orders' ? 'Sales Orders' : 'Client Directory'}
            </h2>
            {activeTab === 'inventory' && (
                <button onClick={() => setShowAddModal(true)} className="gold-button flex items-center gap-2">
                    <Plus className="w-4 h-4" /> New Model
                </button>
            )}
        </div>

        {activeTab === 'inventory' ? (
          <div className="bg-white/[0.07] border border-white/10 shadow-2xl backdrop-blur-sm overflow-hidden rounded-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[8px] uppercase font-bold tracking-widest text-ink/30 bg-white/5">
                  <th className="px-4 py-3">Preview</th>
                  <th className="px-4 py-3">Design Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price (PKR)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map(p => (
                  <tr key={p.id} className="group hover:bg-white/10 transition-colors border-b border-white/5 last:border-0">
                    <td className="px-6 py-4 relative">
                       <div className="w-12 h-16 bg-info border border-white/10 overflow-hidden relative group/preview shadow-lg">
                         {p.imageUrl && p.imageUrl.toLowerCase().includes('.mp4') ? (
                           <video src={p.imageUrl} className="w-full h-full object-cover" muted autoPlay loop />
                         ) : p.imageUrl ? (
                           <img src={p.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                         ) : (
                           <div className="w-full h-full bg-white/5 flex items-center justify-center text-[6px]">NO IMG</div>
                         )}

                         {/* Hover Large Preview */}
                         {p.imageUrl && (
                            <div className="absolute left-full top-0 ml-4 invisible group-hover/preview:visible z-50 w-64 bg-ink border border-gold/30 shadow-2xl overflow-hidden pointer-events-none p-2 space-y-2">
                                <div className="aspect-[4/5] bg-white/5">
                                    {p.imageUrl.toLowerCase().includes('.mp4') ? (
                                        <video src={p.imageUrl} className="w-full h-full object-cover" muted autoPlay loop />
                                    ) : (
                                        <img src={p.imageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                    )}
                                </div>
                                {p.imageUrls && p.imageUrls.length > 1 && (
                                   <div className="grid grid-cols-4 gap-1">
                                      {p.imageUrls.slice(1, 5).map((img, i) => (
                                         <div key={i} className="aspect-square bg-white/5">
                                            <img src={img} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                         </div>
                                      ))}
                                   </div>
                                )}
                                <div className="text-[8px] uppercase font-bold tracking-widest text-gold text-center pt-1 border-t border-white/5">
                                   Full Preview Available
                                </div>
                            </div>
                         )}
                       </div>
                    </td>
                    <td className="px-6 py-4 pointer-events-auto">
                       <Link to={`/product/${p.id}`}>
                         <h4 className="text-[11px] font-serif font-bold hover:text-gold transition-colors">{p.name}</h4>
                       </Link>
                       <div className="flex items-center gap-2 mt-0.5">
                          {p.isNewArrival && <span className="text-[7px] text-gold font-bold uppercase tracking-tighter">New Arrival</span>}
                          <span className="text-[7px] text-white/20 font-bold uppercase tracking-tighter/wider flex items-center gap-1">
                             <ImageIcon className="w-2 h-2" /> {p.imageUrls?.length || 1}
                             {p.fileUrls && p.fileUrls.length > 0 && (
                                <>
                                   <span className="mx-1">•</span>
                                   <Paperclip className="w-2 h-2" /> {p.fileUrls.length}
                                </>
                             )}
                          </span>
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <span className="text-[9px] uppercase font-bold tracking-widest text-ink/40">{p.category}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-[10px] font-mono leading-tight">
                        {p.discountPrice && p.discountPrice > 0 ? (
                          <>
                            <span className="text-ink/20 line-through scale-90 origin-left">PKR {p.price.toLocaleString()}</span>
                            <span className="text-gold">PKR {p.discountPrice.toLocaleString()}</span>
                          </>
                        ) : (
                          <span className="text-ink/40">PKR {p.price.toLocaleString()}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <div className="flex justify-end gap-3 transition-all">
                          <button 
                            onClick={() => handleEditProduct(p)}
                            className="p-2 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all"
                            title="Edit Product"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            type="button"
                            onClick={async () => {
                                 try {
                                   await deleteDoc(doc(db, 'products', p.id));
                                   toast.success("Design removed");
                                 } catch (err: any) {
                                   toast.error("Failed to delete design");
                                   handleFirestoreError(err, OperationType.DELETE, `products/${p.id}`);
                                 }
                            }}
                            className="p-2 text-red-500/70 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-all flex items-center justify-center"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'inquiries' ? (
           <div className="space-y-6">
             {inquiries.map(i => (
                <div key={i.id} className="bg-white/[0.08] border border-white/10 p-10 space-y-8 shadow-2xl backdrop-blur-sm transition-all hover:bg-white/[0.1]">
                   <div className="flex justify-between items-start">
                      <div>
                         <h4 className="text-xl font-serif">{i.name}</h4>
                         <p className="text-xs text-gold font-bold uppercase tracking-widest">{i.whatsapp}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-[10px] uppercase font-bold tracking-widest p-1 border border-white/10 opacity-40">
                           {i.createdAt?.toDate ? i.createdAt.toDate().toLocaleDateString() : 'Recently'}
                        </span>
                        <button 
                          onClick={async () => {
                            try {
                              await deleteDoc(doc(db, 'inquiries', i.id));
                              toast.success("Inquiry deleted");
                            } catch (err: any) {
                              toast.error("Failed to delete inquiry");
                              handleFirestoreError(err, OperationType.DELETE, `inquiries/${i.id}`);
                            }
                          }}
                          className="p-2 text-red-500/30 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                   </div>
                   <p className="text-sm text-white/60 font-light leading-relaxed">{i.description}</p>
                   
                    {i.attachments && i.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-4 pt-4">
                         <span className="w-full text-[9px] uppercase font-bold tracking-widest text-white/30">Attachments:</span>
                         {i.attachments.map((url, fidx) => {
                           const fileName = i.attachmentNames?.[fidx] || `File ${fidx + 1}`;
                           const isImage = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].some(ext => url.toLowerCase().split('?')[0].endsWith(ext)) || url.toLowerCase().includes('image');
                           const isVideo = ['.mp4', '.mov', '.webm', '.m4v'].some(ext => url.toLowerCase().split('?')[0].endsWith(ext)) || url.toLowerCase().includes('video');
                           
                           return (
                             <div key={fidx} className="group relative">
                               <a 
                                 href={url} 
                                 target="_blank" 
                                 rel="noreferrer" 
                                 className="flex items-center gap-2 bg-white/10 pr-3 pl-1 py-1 text-[10px] border border-white/5 hover:border-gold/50 transition-colors"
                               >
                                  {(isImage || isVideo) ? (
                                    <div className="w-6 h-6 bg-black border border-white/10 overflow-hidden">
                                      {isImage ? (
                                        <img src={url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                      ) : (
                                        <video src={url} className="w-full h-full object-cover" />
                                      )}
                                    </div>
                                  ) : (
                                    <div className="w-6 h-6 flex items-center justify-center bg-white/5">
                                      {url.toLowerCase().includes('.pdf') ? <FileText className="w-3 h-3 text-gold" /> :
                                       <Paperclip className="w-3 h-3 text-gold" />} 
                                    </div>
                                  )}
                                  <span className="max-w-[150px] truncate">{fileName}</span>
                                  <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100" />
                               </a>
                               {(isImage || isVideo) && (
                                 <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-3 invisible group-hover:visible z-50 w-64 bg-ink border border-gold/30 shadow-2xl overflow-hidden pointer-events-none p-1 transition-all duration-300 opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100">
                                    <div className="aspect-square bg-black flex items-center justify-center">
                                       {isImage ? (
                                         <img src={url} className="max-w-full max-h-full object-contain shadow-2xl" referrerPolicy="no-referrer" />
                                       ) : (
                                         <video src={url} className="w-full h-full object-contain" muted autoPlay loop />
                                       )}
                                    </div>
                                    <div className="bg-ink/95 p-2 text-center border-t border-white/5">
                                       <p className="text-[10px] text-gold font-bold uppercase tracking-widest truncate">{fileName}</p>
                                       <p className="text-[8px] text-white/20 mt-0.5">{isImage ? 'Image File' : 'Video File'}</p>
                                    </div>
                                 </div>
                               )}
                             </div>
                           );
                         })}
                      </div>
                    )}

                   <div className="pt-6 border-t border-white/5 flex gap-4">
                      <a 
                        href={`https://wa.me/${i.whatsapp.replace(/\s+/g, '')}`} 
                        target="_blank" rel="noreferrer"
                        className="text-[10px] uppercase font-bold tracking-widest text-gold flex items-center gap-2 hover:opacity-70"
                      >
                         Reply on WhatsApp <ExternalLink className="w-3 h-3" />
                      </a>
                   </div>
                </div>
             ))}
           </div>
        ) : activeTab === 'orders' ? (
          <div className="space-y-4">
            {orders.length === 0 && <p className="text-center py-20 text-white/20">No orders placed yet.</p>}
            {orders.map(o => (
               <div key={o.id} className="bg-white/5 border border-white/5 p-8 flex justify-between items-center group">
                  <div className="space-y-2">
                    <span className="text-[9px] uppercase font-bold tracking-widest text-gold">Order #{o.id.slice(0, 6)}</span>
                    <h4 className="text-xl font-serif">{o.customerName}</h4>
                    <p className="text-xs text-white/40">{o.customerEmail}</p>
                  </div>
                  <div className="text-right space-y-2">
                    <div className="text-lg font-mono"><Price pkrAmount={o.total} /></div>
                    <span className={`text-[9px] uppercase font-bold tracking-widest px-3 py-1 rounded-full border ${o.status === 'completed' ? 'border-green-500/50 text-green-500' : 'border-yellow-500/50 text-yellow-500'}`}>
                      {o.status}
                    </span>
                  </div>
               </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {customers.map(c => (
                <div key={c.uid} className="bg-white/5 border border-white/5 p-6 flex items-center gap-6">
                   <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center text-gold">
                      <Users className="w-6 h-6" />
                   </div>
                   <div className="space-y-1">
                      <h4 className="text-lg font-serif">{c.displayName || 'Guest User'}</h4>
                      <p className="text-xs text-white/40">{c.email}</p>
                   </div>
                </div>
             ))}
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAddModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-ink/90 backdrop-blur-sm" onClick={() => { setShowAddModal(false); resetForm(); }} />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative bg-paper w-full max-w-3xl p-6 text-ink max-h-[95vh] overflow-y-auto"
              >
                  <button onClick={() => { setShowAddModal(false); resetForm(); }} className="absolute top-4 right-4 text-ink/20 hover:text-ink"><X className="w-5 h-5" /></button>
                  <h3 className="text-xl font-serif italic mb-6">{isEditing ? 'Edit Design Model' : 'New Model Design'}</h3>
                  <form onSubmit={handleAddProduct} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                     <div className="space-y-3">
                        <div className="space-y-1">
                           <label className="text-[8px] uppercase font-bold tracking-widest text-ink/40">Model Name</label>
                           <input required type="text" value={newProduct.name || ''} className="w-full border-b border-ink/10 py-1 outline-none focus:border-gold text-xs" onChange={e => setNewProduct({...newProduct, name: e.target.value})} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-1">
                               <label className="text-[8px] uppercase font-bold tracking-widest text-ink/40">Category</label>
                               <select value={newProduct.category || 'Rings'} className="w-full border-b border-ink/10 py-1 outline-none focus:border-gold text-xs" onChange={e => setNewProduct({...newProduct, category: e.target.value})}>
                                   <option>Rings</option>
                                   <option>Pendants</option>
                                   <option>Earrings</option>
                                   <option>Islamic Designs</option>
                                   <option>Custom Name Jewelry</option>
                                   <option>Man Ring</option>
                                   <option>Half-Set</option>
                               </select>
                           </div>
                           <div className="space-y-1">
                               <label className="text-[8px] uppercase font-bold tracking-widest text-ink/40">Base Price (PKR)</label>
                               <input required type="number" value={newProduct.price || 0} className="w-full border-b border-ink/10 py-1 outline-none focus:border-gold text-xs" onChange={e => setNewProduct({...newProduct, price: Number(e.target.value)})} />
                           </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div className="space-y-1">
                              <label className="text-[8px] uppercase font-bold tracking-widest text-ink/40">Sale Price</label>
                              <input type="number" value={newProduct.discountPrice || 0} className="w-full border-b border-ink/10 py-1 outline-none focus:border-gold text-xs" placeholder="0" onChange={e => setNewProduct({...newProduct, discountPrice: Number(e.target.value)})} />
                           </div>
                           <div className="space-y-1">
                              <label className="text-[8px] uppercase font-bold tracking-widest text-ink/40">Promo Code</label>
                              <input type="text" value={newProduct.voucherCode || ''} className="w-full border-b border-ink/10 py-1 outline-none focus:border-gold text-xs" placeholder="SALE10" onChange={e => setNewProduct({...newProduct, voucherCode: e.target.value})} />
                           </div>
                        </div>
                        <div className="space-y-1">
                           <label className="text-[8px] uppercase font-bold tracking-widest text-ink/40">Description</label>
                           <textarea value={newProduct.description || ''} className="w-full border-b border-ink/10 py-1 outline-none focus:border-gold text-xs h-16 resize-none" onChange={e => setNewProduct({...newProduct, description: e.target.value})} />
                        </div>
                        <div className="flex gap-6 pt-2">
                           <label className="flex items-center gap-2 cursor-pointer select-none">
                              <input type="checkbox" className="w-3 h-3 accent-gold" onChange={e => setNewProduct({...newProduct, isNewArrival: e.target.checked})} checked={newProduct.isNewArrival} />
                              <span className="text-[8px] uppercase font-bold tracking-widest text-ink/40">New Arrival</span>
                           </label>
                           <label className="flex items-center gap-2 cursor-pointer select-none">
                              <input type="checkbox" className="w-3 h-3 accent-gold" onChange={e => setNewProduct({...newProduct, isFeatured: e.target.checked})} checked={newProduct.isFeatured} />
                              <span className="text-[8px] uppercase font-bold tracking-widest text-ink/40">Featured</span>
                           </label>
                        </div>
                     </div>

                     <div className="space-y-4">
                        <div className="space-y-2">
                           <div className="flex justify-between items-center text-[8px] uppercase font-bold tracking-widest">
                              <label className="text-ink/40 flex items-center gap-2">Images/Videos <ImageIcon className="w-3 h-3" /></label>
                               {!isEditing && <span className={imageFiles.length >= 8 ? 'text-green-500' : 'text-gold'}>{imageFiles.length}/8 Minimum</span>}
                               {isEditing && <span className="text-ink/30 italic">Upload to replace existing ones</span>}
                           </div>
                           <div className="relative group border-2 border-dashed border-ink/10 p-3 hover:border-gold/30 transition-all text-center">
                               <input 
                                  multiple
                                  type="file" 
                                  accept="image/png, image/jpeg, video/mp4"
                                  className="absolute inset-0 opacity-0 cursor-pointer"
                                  onChange={e => {
                                     const files = Array.from(e.target.files || []);
                                     setImageFiles(prev => [...prev, ...files]);
                                  }}
                               />
                               <div className="space-y-1">
                                  <Plus className="w-3 h-3 mx-auto text-ink/20" />
                                  <p className="text-[7px] text-ink/40 font-bold uppercase tracking-tight">Add Visuals</p>
                               </div>
                            </div>
                           
                           {imageFiles.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1 max-h-20 overflow-y-auto">
                                 {imageFiles.map((file, idx) => (
                                    <div key={idx} className="relative w-8 h-10 bg-ink/5 border border-ink/10 group">
                                       {file.type.startsWith('video/') ? (
                                          <Video className="w-3 h-3 m-auto mt-3 text-ink/30" />
                                       ) : (
                                          <img src={URL.createObjectURL(file)} className="w-full h-full object-cover" />
                                       )}
                                       <button 
                                          type="button"
                                          onClick={() => setImageFiles(prev => prev.filter((_, i) => i !== idx))}
                                          className="absolute -top-1 -right-1 bg-red-500 text-white p-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                       >
                                          <X className="w-2 h-2" />
                                       </button>
                                    </div>
                                 ))}
                              </div>
                           )}
                        </div>

                        <div className="space-y-2">
                           <label className="text-[8px] uppercase font-bold tracking-widest text-ink/40 flex items-center gap-2">
                              3D Models (STL/3DM/ZIP/RAR) <Paperclip className="w-3 h-3" />
                              {isEditing && <span className="text-ink/20 lowercase font-normal italic">(Upload to replace)</span>}
                           </label>
                           <div className="relative group border-2 border-dashed border-ink/10 p-3 hover:border-gold/30 transition-all text-center">
                              <input 
                                 multiple
                                 type="file" 
                                 accept=".stl,.3dm,.zip,.rar"
                                 className="absolute inset-0 opacity-0 cursor-pointer"
                                 onChange={e => {
                                    const files = Array.from(e.target.files || []);
                                    setModelFiles(prev => [...prev, ...files]);
                                  }}
                               />
                               <div className="space-y-1">
                                  <Plus className="w-3 h-3 mx-auto text-ink/20" />
                                  <p className="text-[7px] text-ink/40 font-bold uppercase tracking-tight">Add 3D Models</p>
                               </div>
                            </div>

                            {modelFiles.length > 0 && (
                               <div className="space-y-1 max-h-16 overflow-y-auto pt-1">
                                  {modelFiles.map((file, idx) => (
                                     <div key={idx} className="flex items-center justify-between bg-ink/5 px-2 py-0.5 text-[7px] font-bold uppercase tracking-widest border border-ink/5">
                                        <span className="truncate max-w-[120px]">{file.name}</span>
                                        <button type="button" onClick={() => setModelFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-500">
                                           <X className="w-2 h-2" />
                                        </button>
                                     </div>
                                  ))}
                               </div>
                            )}
                        </div>
                        
                        <button 
                           type="submit"
                           disabled={isUploading}
                           className={`gold-button w-full py-2.5 mt-2 flex items-center justify-center gap-3 text-xs tracking-[0.2em] ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                           {isUploading ? (
                              <>Uploading... <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" /></>
                           ) : (
                              'Publish Design'
                           )}
                        </button>
                     </div>
                  </form>
              </motion.div>
          </div>
      )}
    </div>
  );
}
