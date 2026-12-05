import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-5 left-5 z-50 flex items-center gap-2.5 border border-[#F5C400]/50 bg-[#141414] px-3.5 py-2 text-xs font-mono text-[#F5C400]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>SIN CONEXIÓN · MODO LOCAL ACTIVO</span>
    </div>
  );
}
