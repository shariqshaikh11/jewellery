import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: '2025-02-12-preview' as any })
  : null;

app.use(express.json());

// API Route: Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// API Route: Create Stripe Checkout Session
app.post("/api/create-checkout-session", async (req, res) => {
  if (!stripe) {
    return res.status(500).json({ error: "Stripe is not configured on the server." });
  }

  try {
    const { items, currency = 'pkr' } = req.body;
    
    const lineItems = items.map((item: any) => ({
      price_data: {
        currency: currency.toLowerCase(),
        product_data: {
          name: item.name,
          images: [item.imageUrl].filter(Boolean),
          description: item.category,
        },
        unit_amount: Math.round(item.price * 100), // Stripe expects amounts in cents
      },
      quantity: 1,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: `${req.headers.origin}/cart?payment_status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/cart?payment_status=cancelled`,
    });

    res.json({ id: session.id, url: session.url });
  } catch (err: any) {
    console.error("Stripe Session Error:", err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * PRODUCITON NOTE: EasyPaisa / JazzCash Integration
 */
app.post("/api/mobile-wallet-pay", async (req, res) => {
  const { method, mobileNumber, amount, accountTitle } = req.body;
  
  console.log(`Initiating ${method} push for ${mobileNumber} - PKR ${amount}`);

  // For now, we simulate a successful push initialization
  setTimeout(() => {
    res.json({ 
      status: "pending_authorization", 
      message: "USSD Push sent to mobile device.",
      transactionId: "MOCK_" + Math.random().toString(36).substr(2, 9)
    });
  }, 1000);
});

async function startServer() {
  const PORT = 3000;

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Only listen if not running in a serverless environment like Vercel
  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
});

export default app;
