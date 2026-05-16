import React, { useEffect } from 'react';

interface AdSenseProps {
  client?: string;
  slot: string;
  format?: 'auto' | 'fluid' | 'rectangle';
  responsive?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

export const AdSense: React.FC<AdSenseProps> = ({ 
  client = import.meta.env.VITE_ADSENSE_CLIENT_ID || 'ca-pub-XXXXXXXXXXXXXXXX', 
  slot, 
  format = 'auto', 
  responsive = true,
  style = { display: 'block', minWidth: '250px', minHeight: '90px' },
  className = ""
}) => {
  const adRef = React.useRef<HTMLModElement>(null);

  useEffect(() => {
    // Only proceed if the ad slot hasn't been filled yet
    if (adRef.current && !adRef.current.getAttribute('data-adsbygoogle-status')) {
      try {
        // Wait for a tick to ensure the DOM is fully rendered and width is available
        const timer = setTimeout(() => {
          if (adRef.current && adRef.current.offsetWidth > 0) {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
          }
        }, 300);
        return () => clearTimeout(timer);
      } catch (e) {
        console.error('AdSense error:', e);
      }
    }
  }, [slot]); // The effect re-runs if the slot changes (e.g. dynamic ads)

  return (
    <div className={`adsense-container py-8 overflow-hidden flex flex-col justify-center items-center ${className} min-h-[100px]`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={style}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? 'true' : 'false'}
      />
      <div className="text-[9px] uppercase tracking-widest text-ink/10 mt-2 pointer-events-none">Advertisement</div>
    </div>
  );
};
