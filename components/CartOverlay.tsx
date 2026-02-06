
import React, { useState } from 'react';
import { X, ShoppingBag, Minus, Plus, Store } from 'lucide-react';
import { CartItem } from '../types';

interface CartOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  onCheckout: (total: number, items: CartItem[], discount: number) => void;
  autoRules: any[];
}

const CartOverlay: React.FC<CartOverlayProps> = ({
  isOpen,
  onClose,
  cart,
  setCart,
  onCheckout,
  autoRules
}) => {
  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);

  if (!isOpen) return null;

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === 'WELCOME50') {
        setDiscountPercent(0.5);
    } else {
        alert("Invalid Code");
        setDiscountPercent(0);
    }
  };

  const calculateTotals = () => {
      let rawTotal = 0;
      let promoDiscount = 0;
      cart.forEach(item => {
          const itemTotal = item.price * item.count;
          rawTotal += itemTotal;
          const activePromo = autoRules.find((r: any) => r.type === 'PROMOTION' && r.enabled && r.targetCategory === item.category);
          if (activePromo) {
              promoDiscount += itemTotal * activePromo.value;
          }
      });
      const finalTotal = (rawTotal - promoDiscount) * (1 - discountPercent);
      return { rawTotal, finalTotal, promoDiscount };
  };

  const { rawTotal, finalTotal } = calculateTotals();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pointer-events-none">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm pointer-events-auto" onClick={onClose}></div>
        <div className="bg-[#111] w-full max-w-md sm:rounded-3xl rounded-t-3xl border-t sm:border border-white/10 p-6 pointer-events-auto animate-slide-up relative max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-serif font-bold text-white">Checkout</h3>
                <button onClick={onClose} className="p-2 bg-white/5 rounded-full hover:bg-white/10 text-white"><X size={20} /></button>
            </div>
            
            {cart.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-gray-500">
                    <ShoppingBag size={48} className="mb-4 opacity-50" />
                    <p>Your bag is empty.</p>
                </div>
            ) : (
                <>
                   <div className="flex-1 overflow-y-auto space-y-4 mb-6 hide-scrollbar">
                       {cart.map((item) => (
                           <div key={item.id} className="flex justify-between items-center bg-black/40 p-3 rounded-xl border border-white/5">
                               <div>
                                   <p className="font-bold text-white">{item.name}</p>
                                   <p className="text-xs text-[var(--primary-color)]">€{item.price.toFixed(2)}</p>
                               </div>
                               <div className="flex items-center gap-3 bg-white/5 rounded-lg p-1">
                                   <button onClick={() => setCart(prev => prev.map(i => i.id === item.id ? { ...i, count: Math.max(0, i.count - 1) } : i).filter(i => i.count > 0))} className="p-1 hover:text-white text-gray-400"><Minus size={14} /></button>
                                   <span className="text-sm font-mono w-4 text-center text-white">{item.count}</span>
                                   <button onClick={() => setCart(prev => prev.map(i => i.id === item.id ? { ...i, count: i.count + 1 } : i))} className="p-1 hover:text-white text-gray-400"><Plus size={14} /></button>
                               </div>
                           </div>
                       ))}
                   </div>
                   
                   <div className="space-y-4 border-t border-white/10 pt-4">
                       <div className="flex gap-2">
                           <input 
                               placeholder="Discount Code" 
                               value={promoCode}
                               onChange={(e) => setPromoCode(e.target.value)}
                               className="flex-1 bg-black border border-white/10 rounded-xl px-4 text-sm text-white outline-none focus:border-[var(--primary-color)] uppercase placeholder:normal-case"
                           />
                           <button onClick={handleApplyPromo} className="px-4 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl uppercase tracking-widest">Apply</button>
                       </div>
                       
                       <div className="space-y-2">
                           <div className="flex justify-between text-sm text-gray-400">
                               <span>Subtotal</span>
                               <span>€{rawTotal.toFixed(2)}</span>
                           </div>
                           {discountPercent > 0 && (
                               <div className="flex justify-between text-sm text-[var(--primary-color)]">
                                   <span>Discount</span>
                                   <span>-{(discountPercent * 100).toFixed(0)}%</span>
                               </div>
                           )}
                           <div className="flex justify-between text-xl font-bold text-white pt-2 border-t border-white/10">
                               <span>Total</span>
                               <span>€{finalTotal.toFixed(2)}</span>
                           </div>
                       </div>
                       
                       <button onClick={() => onCheckout(finalTotal, cart, discountPercent)} className="w-full bg-[var(--primary-color)] text-black py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 shadow-[0_0_30px_rgba(var(--primary-rgb),0.3)] transition-all flex items-center justify-center gap-2">
                           <Store size={16} />
                           Confirm Order (Pay at Counter)
                       </button>
                   </div>
                </>
            )}
        </div>
    </div>
  );
};

export default CartOverlay;
