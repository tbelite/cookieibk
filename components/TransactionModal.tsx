
import React from 'react';
import { User } from '../types';

interface TransactionModalProps {
    isOpen: boolean;
    user: User | null;
    amount: number | '';
    onAmountChange: (val: number | '') => void;
    onConfirm: () => void;
    onCancel: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
    isOpen, user, amount, onAmountChange, onConfirm, onCancel
}) => {
    if (!isOpen || !user) return null;
    
    // Prevent accidental clicks outside
    const handleBackdropClick = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    return (
       <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-6 backdrop-blur-sm animate-fade-in" onClick={handleBackdropClick}>
           <div className="bg-[#111] w-full max-w-sm rounded-3xl border border-white/10 p-6 space-y-4 animate-slide-up shadow-2xl">
               <div className="text-center">
                   <div className="w-16 h-16 bg-[var(--primary-color)] rounded-full flex items-center justify-center mx-auto mb-4 text-black font-bold text-2xl shadow-[0_0_15px_rgba(var(--primary-rgb),0.4)]">
                       {user.name.charAt(0)}
                   </div>
                   <h3 className="text-xl font-serif font-bold text-white">{user.name}</h3>
                   <p className="text-xs text-gray-500 uppercase tracking-widest">{user.tier} Member</p>
                   {user.memberId && (
                       <p className="text-xs text-gray-400 font-mono mt-1">ID: {user.memberId}</p>
                   )}
               </div>
               <div className="bg-black/40 p-4 rounded-xl border border-white/5">
                   <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Add Stars</label>
                   <input
                      type="number"
                      autoFocus
                      value={amount}
                      onChange={(e) => onAmountChange(parseInt(e.target.value) || '')}
                      placeholder="Amount"
                      className="w-full bg-transparent text-3xl font-mono text-center text-white border-b border-white/20 pb-2 outline-none focus:border-[var(--primary-color)] transition-colors"
                      onKeyDown={(e) => {
                          if (e.key === 'Enter') onConfirm();
                      }}
                   />
               </div>
               <div className="flex gap-3">
                   <button onClick={onCancel} className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-white font-bold text-xs uppercase tracking-widest transition-colors">Cancel</button>
                   <button onClick={onConfirm} className="flex-1 py-3 bg-[var(--primary-color)] hover:brightness-110 rounded-xl text-black font-bold text-xs uppercase tracking-widest shadow-lg transition-all">Confirm</button>
               </div>
           </div>
       </div>
    );
};
