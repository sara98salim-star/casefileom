import React from 'react';
import {
  ShieldCheck,
  Truck,
  Headphones,
  Gift,
  DownloadCloud,
  CreditCard,
  Clock,
  Heart,
  Sparkles,
  Award
} from 'lucide-react';
import { StoreSettings, TrustBadgeIconName } from '../types/store';

interface TrustBadgesBarProps {
  settings?: StoreSettings;
}

const renderBadgeIcon = (icon: TrustBadgeIconName, className = 'w-6 h-6 text-white shrink-0') => {
  switch (icon) {
    case 'Truck':
      return <Truck className={className} />;
    case 'DownloadCloud':
      return <DownloadCloud className={className} />;
    case 'CreditCard':
      return <CreditCard className={className} />;
    case 'Clock':
      return <Clock className={className} />;
    case 'Gift':
      return <Gift className={className} />;
    case 'Heart':
      return <Heart className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Award':
      return <Award className={className} />;
    case 'ShieldCheck':
    default:
      return <ShieldCheck className={className} />;
  }
};

export const TrustBadgesBar: React.FC<TrustBadgesBarProps> = ({ settings }) => {
  const customBadges = (settings?.customBadges || []).filter((b) => b.enabled !== false);
  const showTrustBar = settings?.sections?.showTrustBadges !== false;

  if (!showTrustBar) return null;

  const themeId = settings?.activeThemeId || 'kushk_classic';
  const isEditorial = themeId === 'editorial_calm';
  const isNoir = themeId === 'noir_luxury';
  const isHeritage = themeId === 'oman_heritage';

  const items: Array<{ id: string; title: string; subtitle: string; icon: TrustBadgeIconName }> = [];
  if (settings?.badge2Enabled !== false) {
    items.push({
      id: 'b2',
      title: settings?.badge2Title || 'توصيل سريع',
      subtitle: settings?.badge2Subtitle || 'يصل طلبك بأسرع وقت لكافة محافظات عُمان',
      icon: 'Truck',
    });
  }
  if (settings?.badge4Enabled !== false) {
    items.push({
      id: 'b4',
      title: settings?.badge4Title || 'دفع آمن',
      subtitle: settings?.badge4Subtitle || 'خيارات دفع موثوقة وآمنة عبر Apple Pay والبطاقة والتحويل',
      icon: 'ShieldCheck',
    });
  }
  if (settings?.badge3Enabled !== false) {
    items.push({
      id: 'b3',
      title: settings?.badge3Title || 'دعم فني 24/7',
      subtitle: settings?.badge3Subtitle || 'نحن هنا لمساعدتك كل يوم عبر الواتساب',
      icon: 'Headphones' as TrustBadgeIconName,
    });
  }
  if (settings?.badge1Enabled !== false) {
    items.push({
      id: 'b1',
      title: settings?.badge1Title || 'تغليف أنيق',
      subtitle: settings?.badge1Subtitle || 'بكجات مرتبة وجاهزة للإهداء مع خيار الإهداء',
      icon: 'Gift',
    });
  }
  customBadges.forEach((b) => {
    items.push({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle || '',
      icon: b.icon,
    });
  });

  if (isEditorial || isNoir || isHeritage) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-4">
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${
            isEditorial ? 'border-t border-b border-[var(--kshk-border)] py-8' : ''
          }`}
        >
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`p-5 border transition-colors ${
                isNoir
                  ? 'rounded-none bg-[var(--kshk-surface)] border-[var(--kshk-border)] hover:border-[var(--kshk-primary)]'
                  : isHeritage
                  ? 'rounded-2xl bg-[var(--kshk-surface)] border-[var(--kshk-border)] text-center flex flex-col items-center gap-2.5'
                  : 'rounded-sm bg-[var(--kshk-surface)] border-[var(--kshk-border)] space-y-2'
              }`}
            >
              {isEditorial ? (
                <div className="flex items-center justify-between text-xs font-mono text-[var(--kshk-primary)] font-bold">
                  <span>0{idx + 1}</span>
                  {item.icon === ('Headphones' as TrustBadgeIconName) ? (
                    <Headphones className="w-4 h-4 text-[var(--kshk-primary)]" />
                  ) : (
                    renderBadgeIcon(item.icon, 'w-4 h-4 text-[var(--kshk-primary)]')
                  )}
                </div>
              ) : (
                <div
                  className={`w-10 h-10 bg-[var(--kshk-primary)]/15 border border-[var(--kshk-primary)]/30 flex items-center justify-center shrink-0 mb-2 ${
                    isNoir ? 'rounded-none' : 'rounded-xl'
                  }`}
                >
                  {item.icon === ('Headphones' as TrustBadgeIconName) ? (
                    <Headphones className="w-5 h-5 text-[var(--kshk-primary)]" />
                  ) : (
                    renderBadgeIcon(item.icon, 'w-5 h-5 text-[var(--kshk-primary)]')
                  )}
                </div>
              )}

              <h4 className="font-heading text-sm sm:text-base font-bold text-[var(--kshk-fg)]">
                {item.title}
              </h4>
              {item.subtitle && (
                <p className="text-xs text-[var(--kshk-muted)] leading-relaxed">
                  {item.subtitle}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="bg-[var(--kshk-primary)] text-white border-t border-white/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {items.map((item) => (
            <div key={item.id} className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                {item.icon === ('Headphones' as TrustBadgeIconName) ? (
                  <Headphones className="w-5 h-5 text-white shrink-0" />
                ) : (
                  renderBadgeIcon(item.icon, 'w-5 h-5 text-white shrink-0')
                )}
              </div>
              <div className="space-y-0.5">
                <h4 className="font-heading text-sm sm:text-base font-bold text-white">
                  {item.title}
                </h4>
                {item.subtitle && (
                  <p className="text-xs text-white/80 leading-relaxed">{item.subtitle}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-white/15 text-center">
          <p className="font-heading text-xs sm:text-sm font-semibold text-white/90">
            صُنع بحُب في سلطنــة عُمـــان
          </p>
        </div>
      </div>
    </section>
  );
};

