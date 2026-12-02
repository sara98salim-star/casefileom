import React from 'react';
import { CaseProduct, StoreSettings } from '../types/store';
import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { PriceDisplay } from './OmaniRialSymbol';

interface WishlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  wishlistIds: string[];
  products: CaseProduct[];
  settings: StoreSettings;
  onRemoveFromWishlist: (productId: string) => void;
  onAddToCart: (product: CaseProduct) => void;
  onSelectProduct: (product: CaseProduct) => void;
}

export const WishlistModal: React.FC<WishlistModalProps> = ({
  isOpen,
  onClose,
  wishlistIds,
  products,
  settings,
  onRemoveFromWishlist,
  onAddToCart,
  onSelectProduct
}) => {
  if (!isOpen) return null;

  const currency = settings.currencySymbol || settings.currency || 'ر.ع';
  const decimals = settings.currencyDecimals ?? 3;
  const formatMoney = (val: number) => Number(val).toFixed(decimals);

  const favoriteProducts = products.filter(p => wishlistIds.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border border-stone-200 flex flex-col max-h-[85vh] animate-fadeIn">
        {/* Header */}
        <div className="px-6 py-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-red-800">
              <Heart className="w-4 h-4 fill-red-800" />
            </div>
            <div>
              <h3 className="font-black text-stone-900 text-base">قائمة المفضلة (سلة)</h3>
              <p className="text-[11px] text-stone-500">
                {favoriteProducts.length} {favoriteProducts.length === 1 ? 'قضية محفوظة' : 'قضايا محفوظة'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-200 hover:bg-stone-300 flex items-center justify-center text-stone-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* List of Wishlist Products */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {favoriteProducts.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mx-auto">
                <Heart className="w-8 h-8" />
              </div>
              <h4 className="font-bold text-stone-800 text-sm">قائمة المفضلة فارغة حالياً</h4>
              <p className="text-xs text-stone-500 max-w-xs mx-auto">
                اضغط على علامة القلب ❤️ في أي قضية جنائية لحفظها هنا والرجوع إليها أو شرائها لاحقاً.
              </p>
            </div>
          ) : (
            favoriteProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center gap-3 p-3 rounded-2xl border border-stone-200 hover:border-red-800/40 transition-colors bg-white shadow-xs"
              >
                <img
                  src={product.imageUrl}
                  alt={product.title}
                  className="w-16 h-16 rounded-xl object-cover shrink-0 cursor-pointer"
                  onClick={() => {
                    onSelectProduct(product);
                    onClose();
                  }}
                />
                <div className="flex-1 min-w-0">
                  <h4 
                    onClick={() => {
                      onSelectProduct(product);
                      onClose();
                    }}
                    className="font-bold text-stone-900 text-xs truncate cursor-pointer hover:text-red-800 transition-colors"
                  >
                    {product.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-black text-red-800 text-xs">
                      <PriceDisplay
                        amount={product.price}
                        decimals={decimals}
                        currencySymbol={currency}
                        useNewSymbol={settings.useNewOmaniRialSymbol !== false}
                        amountClassName="font-black text-red-800 text-xs"
                        symbolClassName="w-3.5 h-3.5 text-red-800"
                      />
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-[10px] text-stone-400 line-through">
                        <PriceDisplay
                          amount={product.originalPrice}
                          decimals={decimals}
                          currencySymbol={currency}
                          useNewSymbol={settings.useNewOmaniRialSymbol !== false}
                          amountClassName="text-[10px] text-stone-400"
                          symbolClassName="w-3 h-3 text-stone-400"
                        />
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-stone-500 mt-0.5 block">
                    {product.type === 'physical' ? '📦 صندوق ورقي شحن' : '⚡ ملف رقمي فوري'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      onAddToCart(product);
                      onRemoveFromWishlist(product.id);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-red-800 hover:bg-red-900 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                    title="نقل إلى سلة المشتريات"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">إلى السلة</span>
                  </button>

                  <button
                    onClick={() => onRemoveFromWishlist(product.id)}
                    className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-red-600 transition-colors cursor-pointer"
                    title="حذف من المفضلة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-between items-center text-xs">
          <span className="text-stone-500">
            تُحفظ المفضلة تلقائياً في حسابك
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
