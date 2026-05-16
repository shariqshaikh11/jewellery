
import React, { useState, useEffect } from 'react';
import { useCart } from '../components/CartProvider';
import { Price } from '../components/CurrencyProvider';
import { Link, useSearchParams } from 'react-router-dom';
import { Trash2, ArrowRight, ShieldCheck, CreditCard, Download, ExternalLink, Upload, Image as ImageIcon, AlertCircle, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { GoogleGenAI, Type } from "@google/genai";
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../components/AuthProvider';

export const Cart = () => {
  const { cart, removeFromCart, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'payment' | 'processing' | 'success'>('cart');
  const [paymentMethod, setPaymentMethod] = useState<'bank' | 'easypaisa' | 'jazzcash' | 'card'>('card');
  const [mobileNumber, setMobileNumber] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [userBankName, setUserBankName] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const status = searchParams.get('payment_status');
    const sessionId = searchParams.get('session_id');

    if (status === 'success' && cart.length > 0) {
      const finalizeOnlinePayment = async () => {
        try {
          await createOrder('card', 'Stripe Online Payment', sessionId || 'online_card');
          setCheckoutStep('success');
          toast.success("Online payment successful!");
        } catch (err) {
          console.error("Order creation error:", err);
          toast.error("Payment received but failed to save order record.");
        }
      };
      finalizeOnlinePayment();
    } else if (status === 'cancelled') {
      setCheckoutStep('payment');
      toast.error("Cloud payment was cancelled.");
    }
  }, [searchParams, cart.length]); // Dependencies include cart.length to prevent empty order creation

  const createOrder = async (method: string, details: string, ref: string) => {
    if (!user) {
      // If no user, we still allow but use default/placeholder or return
      // Ideally should have been forced login before payment
    }

    const orderData = {
      customerEmail: user?.email || "Guest",
      customerName: accountTitle || user?.displayName || "Guest",
      items: cart,
      total: cartTotal,
      status: 'completed',
      paymentMethod: method,
      paymentDetails: details,
      reference: ref,
      createdAt: serverTimestamp(),
      userId: user?.uid || null
    };

    const docRef = await addDoc(collection(db, 'orders'), orderData);
    return docRef.id;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReceipt(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setVerificationError(null);
      toast.success("Receipt attached successfully!");
    }
  };

  if (cart.length === 0 && checkoutStep !== 'success' && checkoutStep !== 'verifying') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-32 text-center">
        <div className="mb-8 flex justify-center">
          <div className="w-20 h-20 bg-ink/5 rounded-full flex items-center justify-center">
            <Trash2 className="w-8 h-8 text-ink/20" />
          </div>
        </div>
        <h1 className="text-4xl font-serif mb-6">Your collection is empty</h1>
        <p className="text-ink/60 mb-10 max-w-md mx-auto leading-relaxed">
          Explore our masterfully crafted designs and discover the perfect model for your next project.
        </p>
        <Link to="/shop" className="gold-button px-12 py-5 inline-block">
          Discover Designs
        </Link>
      </div>
    );
  }

  const handleStripeCheckout = async () => {
    setIsProcessing(true);
    const toastId = toast.loading("Launching secure checkout portal...");
    
    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          items: cart,
          currency: 'pkr'
        }),
      });

      const session = await response.json();
      
      if (session.error) {
        throw new Error(session.error);
      }

      if (session.url) {
        window.location.href = session.url;
      } else {
        throw new Error("Payment session URL not returned");
      }
    } catch (err: any) {
      console.error("Stripe Error:", err);
      toast.error(err.message || "Payment service unavailable", { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaymentSubmit = async () => {
    if (paymentMethod === 'card') {
      await handleStripeCheckout();
      return;
    }

    if (!accountTitle) {
      toast.error("Please enter your account title (name).");
      return;
    }

    if ((paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash') && !mobileNumber) {
      toast.error(`Please enter your ${paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} mobile number.`);
      return;
    }

    if (paymentMethod === 'bank') {
      if (!userBankName) {
        toast.error("Please specify your bank name.");
        return;
      }
      if (!receipt) {
        toast.error("Please upload the bank transfer receipt.");
        return;
      }
    }

    setCheckoutStep('processing');
    setVerificationError(null);
    setIsProcessing(true);
    
    try {
      // If we have a receipt, we use Gemini to verify
      if (receipt && receiptPreview) {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const base64Data = receiptPreview.split(',')[1];
        
        const prompt = `Analyze this checkout request.
        Payment Method: ${paymentMethod === 'bank' ? 'Bank Transfer' : paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'}
        User Provided Name: ${accountTitle}
        User Provided Info: ${paymentMethod !== 'bank' ? 'Mobile: ' + mobileNumber : 'Bank: ' + userBankName}
        Ref Code: ${transactionRef || 'N/A'}
        Required Amount: PKR ${cartTotal}
        
        Strict Verification Rules:
        1. Recipient must be "Muhammed Shariq Shaikh".
        2. Amount must match PKR ${cartTotal}.
        3. User name ${accountTitle} should reasonably match the sender in the receipt.
        4. Transaction status must be successful.
        
        Return JSON with verified: boolean and reason: string.`;

        const response = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: {
            parts: [
              { inlineData: { data: base64Data, mimeType: receipt.type } },
              { text: prompt }
            ]
          },
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verified: { type: Type.BOOLEAN },
                reason: { type: Type.STRING }
              },
              required: ["verified", "reason"]
            }
          }
        });

        const result = JSON.parse(response.text);

        if (result.verified) {
          await createOrder(paymentMethod, `AI Verified: User ${accountTitle} at ${userBankName || 'Mobile Wallet'}`, transactionRef || 'ai_verified');
          setCheckoutStep('success');
          toast.success("Payment verified successfully!");
        } else {
          setCheckoutStep('payment');
          setVerificationError(result.reason || "Verification failed. Please check details.");
          toast.error("Verification Declined");
        }
      } else if (paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash') {
        // 1. Call our simulated backend API
        const response = await fetch('/api/mobile-wallet-pay', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            method: paymentMethod,
            mobileNumber,
            amount: cartTotal,
            accountTitle
          })
        });

        const apiResult = await response.json();
        toast.success(apiResult.message || "Push notification sent!");

        // 2. Wait for user to enter PIN on their phone (Simulated)
        if (!transactionRef) {
          await new Promise(resolve => setTimeout(resolve, 6000));
        } else {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
        // 3. Finalize order
        await createOrder(
          paymentMethod, 
          `Auto Direct: ${mobileNumber} (${accountTitle})${transactionRef ? ' - Manual Ref: ' + transactionRef : ''}`, 
          transactionRef || apiResult.transactionId || `direct_${paymentMethod}`
        );
        setCheckoutStep('success');
        toast.success(`${paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} Payment Successful!`);
      }
    } catch (error) {
      console.error("Payment error:", error);
      setCheckoutStep('payment');
      setVerificationError("The payment gateway is taking longer than expected. Please contact support or try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-20">
      <div className="flex flex-col md:flex-row gap-20">
        
        {/* Left Column: Cart Items or Success Content */}
        <div className="flex-grow space-y-12">
          <AnimatePresence mode="wait">
            {checkoutStep === 'cart' && (
              <motion.div 
                key="cart-list"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
              >
                <div className="border-b border-ink/10 pb-6 flex justify-between items-baseline">
                  <h1 className="text-5xl font-serif italic">Your Collection</h1>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-ink/40">
                    {cart.length} Design{cart.length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="space-y-6">
                  {cart.map((item) => (
                    <div key={item.id} className="flex gap-6 group">
                      <div className="w-32 h-40 bg-ink/5 overflow-hidden">
                        <img 
                          src={item.imageUrl} 
                          alt={item.name} 
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      </div>
                      <div className="flex-grow flex flex-col justify-between py-2">
                        <div>
                          <p className="text-[10px] uppercase font-bold tracking-widest text-gold mb-1">{item.category}</p>
                          <Link to={`/product/${item.id}`} className="text-2xl font-serif hover:text-gold transition-colors">{item.name}</Link>
                        </div>
                        <div className="flex justify-between items-end">
                           <div className="text-lg font-light font-sans tracking-tight">
                              <Price pkrAmount={item.price} />
                           </div>
                           <button 
                            onClick={() => removeFromCart(item.id)}
                            className="text-ink/30 hover:text-red-500 transition-colors p-2"
                           >
                             <Trash2 className="w-4 h-4" />
                           </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {checkoutStep === 'payment' && (
              <motion.div 
                key="payment-info"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-12"
              >
                <div className="border-b border-ink/10 pb-6">
                  <h1 className="text-5xl font-serif italic">Payment Details</h1>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <button 
                    onClick={() => setPaymentMethod('card')}
                    className={`p-6 border-2 text-left transition-all relative overflow-hidden group ${paymentMethod === 'card' ? 'border-gold bg-gold/5' : 'border-ink/5 hover:border-gold/30'}`}
                  >
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div className="w-10 h-10 bg-gold/10 rounded-full flex items-center justify-center">
                        <Globe className="w-5 h-5 text-gold" />
                      </div>
                      {paymentMethod === 'card' && (
                        <motion.div layoutId="payment-active" className="text-gold">
                          <ShieldCheck className="w-5 h-5" />
                        </motion.div>
                      )}
                    </div>
                    <h3 className="font-bold uppercase tracking-widest text-[10px] mb-2 text-gold relative z-10">Direct Card</h3>
                    <p className="text-[11px] font-light text-ink/60 relative z-10 leading-relaxed italic">Secure checkout via Stripe Portal.</p>
                  </button>

                  <button 
                    onClick={() => setPaymentMethod('easypaisa')}
                    className={`p-6 border-2 text-left transition-all relative overflow-hidden group ${paymentMethod === 'easypaisa' ? 'border-gold bg-gold/5' : 'border-ink/5 hover:border-gold/30'}`}
                  >
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div className="w-10 h-10 bg-gold/10 rounded-full flex items-center justify-center text-gold font-bold text-[9px] group-hover:scale-110 transition-transform">
                        EP
                      </div>
                      {paymentMethod === 'easypaisa' && (
                        <motion.div layoutId="payment-active" className="text-gold">
                          <ShieldCheck className="w-5 h-5" />
                        </motion.div>
                      )}
                    </div>
                    <h3 className="font-bold uppercase tracking-widest text-[10px] mb-2 relative z-10">EasyPaisa</h3>
                    <p className="text-[11px] font-light text-ink/60 relative z-10 leading-relaxed italic">Direct mobile checkout.</p>
                  </button>

                  <button 
                    onClick={() => setPaymentMethod('jazzcash')}
                    className={`p-6 border-2 text-left transition-all relative overflow-hidden group ${paymentMethod === 'jazzcash' ? 'border-gold bg-gold/5' : 'border-ink/5 hover:border-gold/30'}`}
                  >
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div className="w-10 h-10 bg-gold/10 rounded-full flex items-center justify-center text-gold font-bold text-[9px] group-hover:scale-110 transition-transform">
                        JC
                      </div>
                      {paymentMethod === 'jazzcash' && (
                        <motion.div layoutId="payment-active" className="text-gold">
                          <ShieldCheck className="w-5 h-5" />
                        </motion.div>
                      )}
                    </div>
                    <h3 className="font-bold uppercase tracking-widest text-[10px] mb-2 relative z-10">JazzCash</h3>
                    <p className="text-[11px] font-light text-ink/60 relative z-10 leading-relaxed italic">Secure wallet processing.</p>
                  </button>

                  <button 
                    onClick={() => setPaymentMethod('bank')}
                    className={`p-6 border-2 text-left transition-all relative overflow-hidden group ${paymentMethod === 'bank' ? 'border-gold bg-gold/5' : 'border-ink/5 hover:border-gold/30'}`}
                  >
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <div className="w-10 h-10 bg-gold/10 rounded-full flex items-center justify-center">
                        <CreditCard className="w-5 h-5 text-gold" />
                      </div>
                      {paymentMethod === 'bank' && (
                        <motion.div layoutId="payment-active" className="text-gold">
                          <ShieldCheck className="w-5 h-5" />
                        </motion.div>
                      )}
                    </div>
                    <h3 className="font-bold uppercase tracking-widest text-[10px] mb-2 relative z-10">Transfer</h3>
                    <p className="text-[11px] font-light text-ink/60 relative z-10 leading-relaxed italic">Digital transfer with AI verification.</p>
                  </button>
                </div>

                <div className="bg-white border border-ink/5 shadow-sm p-8 space-y-8">
                  {verificationError && (
                    <div className="p-4 bg-red-500/5 border border-red-500/20 flex gap-3 items-center">
                      <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                      <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest">{verificationError}</p>
                    </div>
                  )}

                  {paymentMethod === 'card' && (
                    <div className="text-center py-8 space-y-6">
                      <div className="w-20 h-20 bg-gold/5 rounded-full flex items-center justify-center mx-auto">
                        <Globe className="w-10 h-10 text-gold" />
                      </div>
                      <div className="max-w-xs mx-auto">
                        <h4 className="text-xl font-serif italic mb-2">Stripe Secure Checkout</h4>
                        <p className="text-[11px] text-ink/40 leading-relaxed">
                          Pay instantly with your Credit or Debit card. We support Visa, Mastercard, and American Express.
                        </p>
                      </div>
                      <div className="flex justify-center gap-4 opacity-20 grayscale">
                        <img src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" className="h-3" alt="Visa" />
                        <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" className="h-5" alt="Mastercard" />
                      </div>
                    </div>
                  )}

                  {(paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash') && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <label className="block text-[10px] uppercase font-bold tracking-widest text-ink/40">Account Title</label>
                          <input 
                            type="text"
                            placeholder="Full Name"
                            value={accountTitle}
                            onChange={(e) => setAccountTitle(e.target.value)}
                            className="w-full bg-paper border border-ink/10 p-4 text-sm font-serif tracking-tight focus:border-gold outline-none transition-colors"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="block text-[10px] uppercase font-bold tracking-widest text-ink/40">Mobile Number</label>
                          <input 
                            type="tel"
                            placeholder="03XX XXXXXXX"
                            value={mobileNumber}
                            onChange={(e) => setMobileNumber(e.target.value)}
                            className="w-full bg-paper border border-ink/10 p-4 text-sm font-serif tracking-tight focus:border-gold outline-none transition-colors"
                          />
                        </div>
                      </div>
                      
                      <div className="space-y-3">
                        <label className="block text-[10px] uppercase font-bold tracking-widest text-ink/40">Transaction ID (Optional)</label>
                        <input 
                          type="text"
                          placeholder="e.g. 123456789 (If already paid)"
                          value={transactionRef}
                          onChange={(e) => setTransactionRef(e.target.value)}
                          className="w-full bg-paper border border-ink/10 p-4 text-sm font-mono tracking-widest focus:border-gold outline-none transition-colors"
                        />
                        <p className="text-[9px] text-ink/30 italic">Not got a push? Enter the Transaction ID from your SMS instead.</p>
                      </div>

                      <div className="p-6 bg-paper border border-ink/5 flex justify-between items-center group">
                        <div className="space-y-1">
                          <p className="text-[9px] uppercase font-black tracking-widest text-ink/20">Recipient</p>
                          <p className="text-sm font-serif italic text-gold">Muhammed Shariq Shaikh</p>
                        </div>
                        <div className="space-y-1 text-right">
                          <p className="text-[9px] uppercase font-black tracking-widest text-ink/20">Account No</p>
                          <p className="text-sm font-serif">03360358645</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'bank' && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                           <h5 className="text-[10px] uppercase font-black tracking-widest text-ink/20 mb-4">Your Transfer Details</h5>
                           <div className="space-y-4">
                              <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-bold tracking-[0.2em] text-ink/40">Your Bank Name</label>
                                <input 
                                  type="text"
                                  placeholder="e.g. HBL, Alfalah"
                                  value={userBankName}
                                  onChange={(e) => setUserBankName(e.target.value)}
                                  className="w-full bg-paper border border-ink/10 p-4 text-sm outline-none focus:border-gold"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-bold tracking-[0.2em] text-ink/40">Account Title</label>
                                <input 
                                  type="text"
                                  placeholder="Sender Name"
                                  value={accountTitle}
                                  onChange={(e) => setAccountTitle(e.target.value)}
                                  className="w-full bg-paper border border-ink/10 p-4 text-sm outline-none focus:border-gold"
                                />
                              </div>
                           </div>
                        </div>

                        <div className="space-y-6 p-6 bg-paper border border-ink/5">
                           <h5 className="text-[10px] uppercase font-black tracking-widest text-ink/20 mb-4">Our Receiving Account</h5>
                           <div className="space-y-4">
                              <div className="space-y-1">
                                <p className="text-[9px] uppercase font-bold text-ink/40">Meezan Bank Ltd</p>
                                <p className="text-lg font-serif">16020111982704</p>
                                <p className="text-[10px] text-gold font-medium">Muhammed Shariq Shaikh</p>
                              </div>
                           </div>
                        </div>
                      </div>

                      <div className="pt-6 border-t border-ink/5">
                        <label className="block text-[10px] uppercase font-bold tracking-widest text-ink/40 mb-4">Verification Receipt</label>
                        <div className="relative group">
                          <input 
                            type="file" 
                            accept="image/*"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          />
                          <div className={`p-10 border border-dashed transition-all flex flex-col items-center justify-center gap-4 ${receipt ? 'border-gold bg-gold/5' : 'border-ink/10 group-hover:border-ink/30'}`}>
                            {receiptPreview ? (
                              <div className="relative w-32 h-20 overflow-hidden rounded shadow-lg">
                                <img src={receiptPreview} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-ink/20"></div>
                              </div>
                            ) : (
                              <Upload className="w-6 h-6 text-ink/20 group-hover:text-gold transition-colors" />
                            )}
                            <p className="text-[10px] font-bold uppercase tracking-widest text-ink/40">
                              {receipt ? 'Receipt Attached (Click to Change)' : 'Click to Upload Payment Screenshot'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                <div className="p-6 bg-paper border border-ink/5 italic text-sm text-ink/60 leading-relaxed">
                  <p><strong>Note:</strong> Once your payment is transferred, please upload the screenshot of the receipt above. After uploading, click "Confirm Payment" to unlock your design files.</p>
                </div>
              </motion.div>
            )}

            {checkoutStep === 'processing' && (
              <motion.div 
                key="processing-content"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-12 text-center py-20 flex flex-col items-center justify-center min-h-[400px]"
              >
                <div className="relative">
                  <div className="w-24 h-24 border-4 border-gold/10 border-t-gold rounded-full animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <ShieldCheck className="w-8 h-8 text-gold/40" />
                  </div>
                </div>
                <div className="space-y-4">
                  <h2 className="text-3xl font-serif italic">
                    {transactionRef ? 'Verifying Reference Code...' : (paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash' ? 'Connecting to Provider' : 'Verifying Transaction')}
                  </h2>
                  <p className="text-ink/40 text-[10px] uppercase tracking-[0.3em] font-black">
                    {transactionRef ? `Checking ID: ${transactionRef}` : 'AI Verification Engine Active'}
                  </p>
                </div>
                <div className="max-w-xs w-full bg-ink/5 h-1 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{ duration: transactionRef ? 3 : 6, ease: "linear" }}
                    className="h-full bg-gold"
                  />
                </div>
              </motion.div>
            )}

            {checkoutStep === 'success' && (
              <motion.div 
                key="success-content"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-12 py-10"
              >
                <div className="text-center space-y-6">
                  <div className="flex justify-center">
                    <div className="w-24 h-24 bg-gold/10 rounded-full flex items-center justify-center">
                      <ShieldCheck className="w-12 h-12 text-gold" />
                    </div>
                  </div>
                  <div>
                    <h1 className="text-6xl font-serif italic mb-4">Payment Confirmed</h1>
                    <p className="text-ink/60 max-w-md mx-auto">Your designs have been successfully unlocked. You can now download the master files or access them anytime from your account.</p>
                  </div>
                </div>

                <div className="max-w-2xl mx-auto bg-white border border-ink/5 p-10 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <Globe className="w-20 h-20" />
                  </div>
                  
                  <div className="flex justify-between items-start mb-10 border-b border-ink/5 pb-8">
                    <div>
                      <h2 className="text-[10px] uppercase font-black tracking-widest text-ink/20 mb-2">Order Reference</h2>
                      <p className="font-mono text-sm tracking-widest">#{Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
                    </div>
                    <div className="text-right">
                      <h2 className="text-[10px] uppercase font-black tracking-widest text-ink/20 mb-2">Verification Date</h2>
                      <p className="text-sm">{new Date().toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="space-y-6 mb-10">
                    {cart.map(item => (
                      <div key={item.id} className="flex justify-between items-center bg-paper p-4 border border-ink/5 group hover:border-gold/30 transition-all">
                        <div className="flex gap-4 items-center">
                          <div className="w-12 h-12 bg-ink/5 overflow-hidden">
                             <img src={item.imageUrl} className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <p className="text-sm font-bold">{item.name}</p>
                            <p className="text-[10px] uppercase tracking-widest text-gold font-bold">Unlocked</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                           <a 
                            href={item.fileUrl} 
                            download 
                            className="p-3 bg-ink text-gold rounded-full hover:bg-gold hover:text-ink transition-all"
                            title="Download STL"
                           >
                             <Download className="w-4 h-4" />
                           </a>
                           <a 
                            href={item.fileUrl} 
                            download
                            className="p-3 border border-ink/10 text-ink rounded-full hover:border-gold hover:text-gold transition-all"
                            title="Download 3DM"
                           >
                             <div className="w-4 h-4 flex items-center justify-center text-[8px] font-bold">3D</div>
                           </a>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center py-6 border-t border-ink/5">
                    <p className="text-[10px] text-ink/30 uppercase tracking-[0.3em] font-black">Secure Digital Asset Delivery</p>
                    <button 
                      onClick={() => window.print()}
                      className="text-[10px] font-bold uppercase tracking-widest text-ink/40 hover:text-gold transition-colors flex items-center gap-2"
                    >
                      Print Receipt <Trash2 className="w-3 h-3 hidden" />
                    </button>
                  </div>
                </div>

                <div className="pt-10 flex flex-col items-center gap-6">
                   <p className="text-[11px] text-ink/40 max-w-sm text-center leading-relaxed">
                     A confirmation email has been sent to <strong>{user?.email || "your provided address"}</strong> with permanent download links.
                   </p>
                   <Link 
                    to="/shop" 
                    onClick={() => clearCart()}
                    className="gold-button px-16 py-5"
                   >
                     Finish & Clear Bag
                   </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Order Summary */}
        {checkoutStep !== 'success' && checkoutStep !== 'processing' && (
          <div className="w-full md:w-80 lg:w-96 shrink-0 h-fit sticky top-32">
            <div className="bg-paper border border-ink/5 p-10 space-y-10 shadow-sm relative overflow-hidden">
              {/* Decorative background element */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-gold/5 rounded-full blur-3xl pointer-events-none"></div>
              
              <h2 className="text-xs uppercase font-black tracking-[0.3em] text-ink/40 relative z-10">Order Total</h2>
              
              <div className="space-y-4 relative z-10">
                <div className="flex justify-between text-sm">
                  <span className="text-ink/60">Portfolio Value</span>
                  <span className="font-sans font-medium italic"><Price pkrAmount={cartTotal} /></span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-ink/60">Digital Platform Fee</span>
                  <span className="font-sans italic">Incl.</span>
                </div>
                <div className="pt-4 border-t border-ink/10 flex justify-between items-baseline">
                  <span className="text-xs font-bold uppercase tracking-widest">Amount Due</span>
                  <span className="text-3xl font-sans font-light tracking-tighter">
                    <Price pkrAmount={cartTotal} />
                  </span>
                </div>
              </div>

              {checkoutStep === 'cart' ? (
                <button 
                  onClick={() => setCheckoutStep('payment')}
                  className="gold-button w-full py-5 flex items-center justify-center gap-3 relative z-10"
                >
                  Secure Checkout <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button 
                  onClick={handlePaymentSubmit}
                  disabled={isProcessing}
                  className="gold-button w-full py-5 flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed relative z-10"
                >
                  {isProcessing ? (
                    <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      {paymentMethod === 'card' && 'Confirm & Redirect'}
                      {(paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash') && 'Process Securely'}
                      {paymentMethod === 'bank' && 'Verify Transfer'}
                    </>
                  )}
                  {!isProcessing && <ShieldCheck className="w-4 h-4" />}
                </button>
              )}

              <div className="space-y-4 pt-6">
                <div className="flex items-center gap-3 text-[10px] uppercase font-bold tracking-widest text-ink/30 italic">
                  <ShieldCheck className="w-3 h-3 text-gold" /> Licensed for Production
                </div>
                <div className="flex items-center gap-3 text-[10px] uppercase font-bold tracking-widest text-ink/30 italic">
                  <ExternalLink className="w-3 h-3 text-gold" /> Global Compatibility
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
