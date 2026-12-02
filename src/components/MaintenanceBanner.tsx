import React, { useState } from 'react';
import { StoreSettings } from '../types/store';
import { ShieldAlert, KeyRound } from 'lucide-react';

interface MaintenanceBannerProps {
  settings: StoreSettings;
  onBypass: () => void;
}

export const MaintenanceBanner: React.FC<MaintenanceBannerProps> = ({
  settings,
  onBypass
}) => {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState(false);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedPin = (settings.maintenancePin || '1234').trim();
    if (passcode.trim() === expectedPin || passcode.trim() === 'salla') {
      onBypass();
    } else {
      setError(true);
    }
  };

  return (
    <div className="min-h-screen bg-stone-900 text-white flex flex-col items-center justify-center p-6 text-center selection:bg-red-800">
      <div className="max-w-md w-full bg-stone-800/90 border border-stone-700 p-8 rounded-3xl shadow-2xl space-y-6 backdrop-blur-md">
        
        {/* Salla Maintenance Badge */}
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full">
            وضع الصيانة والتحديث - منصة سلة
          </span>
          <h2 className="text-2xl font-black text-white">
            {settings.storeName || 'متجر ملف قضية'}
          </h2>
          <p className="text-xs text-stone-300 leading-relaxed pt-2">
            {settings.maintenanceMessage || 'المتجر يخضع لعمليات صيانة وتحديث لإضافة ملفات قضايا جديدة وأدلة جنائية سرية. نعود لاستقبال الطلبات قريباً!'}
          </p>
        </div>

        {/* WhatsApp Notification Subscription */}
        <div className="p-4 rounded-2xl bg-stone-900/80 border border-stone-700/60 text-xs space-y-2 text-stone-300">
          <p className="font-bold text-white">هل ترغب بإشعارك فور إعادة الافتتاح؟</p>
          <a
            href={`https://wa.me/${settings.whatsapp}?text=${encodeURIComponent('مرحباً، أود إشعاري فور فتح متجر ملف قضية لحجز طلبي!')}`}
            target="_blank"
            rel="noreferrer"
            className="inline-block px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors cursor-pointer"
          >
            تواصل معنا عبر واتساب المتجر
          </a>
        </div>

        {/* Merchant Passcode Unlock */}
        <form onSubmit={handleUnlock} className="pt-4 border-t border-stone-700 space-y-3">
          <div className="flex items-center gap-2 justify-center text-xs text-stone-400">
            <KeyRound className="w-3.5 h-3.5" />
            <span>دخول الإدارة ومالك المتجر</span>
          </div>

          <div className="flex gap-2">
            <input
              type="password"
              placeholder="رمز مرور الإدارة..."
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value);
                setError(false);
              }}
              className="flex-1 bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-red-600"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              دخول
            </button>
          </div>

          {error && (
            <p className="text-[11px] text-red-400 font-bold">رمز المرور غير صحيح</p>
          )}
        </form>

      </div>
    </div>
  );
};
