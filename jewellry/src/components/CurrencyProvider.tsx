import React, { createContext, useContext, useEffect, useState } from 'react';

interface CurrencyContextType {
  currency: string;
  symbol: string;
  rate: number;
}

const CurrencyContext = createContext<CurrencyContextType>({ currency: 'PKR', symbol: 'Rs.', rate: 1 });

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState({ currency: 'PKR', symbol: 'PKR', rate: 1 });

  useEffect(() => {
    const fetchLocale = async () => {
      try {
        // Try multiple services in case one is blocked
        const endpoints = [
          'https://ipapi.co/json/',
          'https://ip-api.com/json'
        ];

        let json: any = null;
        for (const url of endpoints) {
          try {
            const res = await fetch(url);
            if (res.ok) {
              json = await res.json();
              break;
            }
          } catch (e) {
            continue;
          }
        }
        
        if (!json) throw new Error("All IP discovery services failed");
        
        const userCurrency = json.currency || (json.countryCode === 'PK' ? 'PKR' : 'USD');
        
        // Simple internal exchange rates relative to PKR
        // (In a real app, use a proper currency API)
        const rates: Record<string, number> = {
          'PKR': 1,
          'USD': 0.0036,
          'EUR': 0.0034,
          'GBP': 0.0028,
          'AED': 0.013,
          'SAR': 0.014,
          'CAD': 0.0049,
          'AUD': 0.0055,
        };

        const rate = rates[userCurrency] || 1;
        const symbol = userCurrency;

        setData({ currency: userCurrency, symbol, rate });
      } catch (err) {
        // Silently fallback to PKR instead of throwing/logging loudly if needed
        console.warn("Using default currency (PKR) due to: ", err instanceof Error ? err.message : "Network error");
      }
    };
    fetchLocale();
  }, []);

  return (
    <CurrencyContext.Provider value={data}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);

export const Price = ({ pkrAmount }: { pkrAmount: number }) => {
  const { symbol, rate } = useCurrency();
  const converted = pkrAmount * rate;
  
  return (
    <span className="font-sans">
      {symbol} {converted.toLocaleString(undefined, { minimumFractionDigits: converted < 1 ? 4 : 2, maximumFractionDigits: 2 })}
    </span>
  );
};
