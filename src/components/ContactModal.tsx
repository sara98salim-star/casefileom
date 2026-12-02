import React, { useState } from 'react';
import { 
  X, 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  MessageCircle, 
  Send, 
  CheckCircle2, 
  ShieldCheck,
  Building2
} from 'lucide-react';
import { StoreSettings } from '../types/store';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StoreSettings;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  settings
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('طلب استفسار عن قضية');
  const [message, setMessage] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate sending inquiry to WhatsApp
    const text = `السلام عليكم متجر ملف قضية،\nالاسم: ${name}\nرقم الهاتف: ${phone}\nالموضوع: ${subject}\nالرسالة: ${message}`;
    const whatsappUrl = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
    setSentSuccess(true);
    setTimeout(() => {
      setSentSuccess(false);
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 text-stone-900">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-6">
        
        {/* Header */}
        <div className="bg-[#800000] text-white p-6 relative">
          <button 
            onClick={onClose}
            className="absolute top-5 left-5 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 text-xs font-bold text-red-200 uppercase tracking-widest mb-1.5">
            <MessageCircle className="w-4 h-4" />
            <span>خدمة العملاء والدعم الفني</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black">
            تواصل مع فريق "ملف قضية"
          </h3>
          <p className="text-xs text-red-100 mt-1 max-w-md leading-relaxed">
            نسعد بخدمتكم والإجابة على أي استفسار حول القضايا، مواعيد الشحن، أو طلبات الجملة والفعاليات في سلطنة عُمان.
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          
          {/* Quick Contact Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            
            {/* WhatsApp Direct */}
            <a
              href={`https://wa.me/${settings.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center gap-3 text-emerald-900"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-xs">محادثة واتساب سريعة</div>
                <div className="text-[11px] text-emerald-700 font-mono">+{settings.whatsapp}</div>
              </div>
            </a>

            {/* Direct Phone Call */}
            <a
              href={`tel:${settings.phone}`}
              className="p-3.5 rounded-2xl bg-red-50 border border-red-200 hover:bg-red-100 transition-colors flex items-center gap-3 text-red-900"
            >
              <div className="w-10 h-10 rounded-xl bg-red-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-xs">اتصال هاتفي مباشر</div>
                <div className="text-[11px] text-red-700 font-mono">{settings.phone}</div>
              </div>
            </a>

            {/* Email */}
            <a
              href={`mailto:${settings.email}`}
              className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 hover:bg-stone-100 transition-colors flex items-center gap-3 text-stone-900"
            >
              <div className="w-10 h-10 rounded-xl bg-stone-800 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Mail className="w-5 h-5" />
              </div>
              <div className="overflow-hidden">
                <div className="font-bold text-xs">البريد الإلكتروني</div>
                <div className="text-[11px] text-stone-500 font-mono truncate">{settings.email}</div>
              </div>
            </a>

            {/* Working Hours */}
            <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 flex items-center gap-3 text-stone-900">
              <div className="w-10 h-10 rounded-xl bg-stone-200 text-stone-800 flex items-center justify-center shrink-0 shadow-xs">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-xs">أوقات العمل والرد</div>
                <div className="text-[11px] text-stone-500">{settings.supportHours}</div>
              </div>
            </div>

          </div>

          {/* Location & Legal Oman Note */}
          <div className="p-3.5 rounded-xl bg-[#faf8f6] border border-stone-200 text-xs text-stone-700 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-red-800 shrink-0" />
              <span>المقر: {settings.supportAddress || 'مسقط، سلطنة عُمان'}</span>
            </div>
            <span className="text-[11px] text-stone-500">استجابة سريعة {settings.supportResponseTime}</span>
          </div>

          {/* Fast Message Form */}
          <div className="space-y-3 pt-2 border-t border-stone-100">
            <h4 className="font-black text-xs text-stone-900">أو أرسل استفسارك مباشرة عبر النموذج:</h4>
            
            {sentSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>تم تجهيز رسالتك وفتح محادثة الواتساب للتأكيد الفوري!</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">الاسم الكريم *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: أحمد الحارثي"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">رقم الهاتف (عُمان) *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="91234567"
                    className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 font-mono focus:border-red-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">موضوع الاستفسار</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2 text-xs text-stone-900 focus:border-red-800"
                >
                  <option value="استفسار عن طريقة لعبة معينة">استفسار عن طريقة لعبة معينة</option>
                  <option value="متابعة شحنة وتوصيل في عُمان">متابعة شحنة وتوصيل في عُمان</option>
                  <option value="طلب قضايا بالجملة أو لفعالية">طلب قضايا بالجملة أو لفعالية</option>
                  <option value="استفسار عن الدفع البنكي والتحويل">استفسار عن الدفع البنكي والتحويل</option>
                  <option value="أخرى">أخرى</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">نص الرسالة *</label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="اكتب استفسارك هنا..."
                  className="w-full bg-white border border-stone-300 rounded-xl p-2.5 text-xs text-stone-900 focus:border-red-800"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>إرسال الرسالة إلى خدمة العملاء</span>
              </button>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
};
