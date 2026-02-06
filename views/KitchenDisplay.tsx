
import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { Transaction, OrderStatus } from '../types';
import { CheckCircle2, Clock, ChefHat, Bell, ArrowLeft, RefreshCw, RotateCcw } from 'lucide-react';

interface KitchenDisplayProps {
  onExit: () => void;
}

const KitchenDisplay: React.FC<KitchenDisplayProps> = ({ onExit }) => {
  const [orders, setOrders] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Orders are queried by timestamp descending to get latest first.
    // Filtering for 'PURCHASE' is done client-side to avoid complex composite indexes if not set up.
    const q = query(
      collection(db, 'transactions'),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const incomingOrders = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Transaction[];
      
      // Filter locally for active kitchen orders
      const activeOrders = incomingOrders.filter(o => 
        o.type === 'PURCHASE' && 
        o.status !== 'COMPLETED' && 
        o.status !== 'CANCELLED'
      );
      
      setOrders(activeOrders);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const updateStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const orderRef = doc(db, 'transactions', orderId);
      const updateData: any = { status: newStatus };
      if (newStatus === 'COMPLETED') {
        updateData.completedTimestamp = Date.now();
      }
      await updateDoc(orderRef, updateData);
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const getStatusColor = (status?: OrderStatus) => {
    switch (status) {
      case 'PENDING': return 'border-l-4 border-red-500 bg-red-900/10';
      case 'PREPARING': return 'border-l-4 border-yellow-500 bg-yellow-900/10';
      case 'READY': return 'border-l-4 border-green-500 bg-green-900/10';
      default: return 'border-gray-700 bg-[#111]';
    }
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getElapsedMinutes = (timestamp: number) => {
    const diff = Date.now() - timestamp;
    return Math.floor(diff / 60000);
  };

  return (
    <div className="h-full bg-black text-white flex flex-col font-sans">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-[#050505]">
        <div className="flex items-center gap-4">
          <button onClick={onExit} className="p-2 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors">
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-serif font-bold text-white flex items-center gap-2">
            <ChefHat className="text-[var(--primary-color)]" /> 
            Kitchen Display
          </h1>
        </div>
        <div className="flex items-center gap-4">
           <div className="text-right">
             <p className="text-xs text-gray-500 uppercase tracking-widest">Active Orders</p>
             <p className="text-xl font-bold text-white font-mono">{orders.length}</p>
           </div>
           <div className="h-8 w-px bg-white/10"></div>
           <div className="animate-pulse text-green-500">
             <RefreshCw size={18} />
           </div>
        </div>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden p-6">
        <div className="flex gap-6 h-full min-w-max">
          
          {/* COLUMN: PENDING */}
          <div className="w-80 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-bold text-gray-400 uppercase tracking-widest text-sm flex items-center gap-2">
                <Bell size={16} /> Pending
              </h3>
              <span className="bg-red-500/20 text-red-400 text-xs font-bold px-2 py-1 rounded-full">
                {orders.filter(o => !o.status || o.status === 'PENDING').length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {orders.filter(o => !o.status || o.status === 'PENDING').map(order => (
                <div key={order.id} className={`p-4 rounded-xl border border-white/5 shadow-lg relative group ${getStatusColor('PENDING')}`}>
                   <div className="flex justify-between items-start mb-3">
                      <span className="text-2xl font-mono font-bold text-white">#{order.id.slice(-4).toUpperCase()}</span>
                      <span className="text-xs text-red-300 font-mono">+{getElapsedMinutes(order.timestamp)}m</span>
                   </div>
                   <div className="space-y-1 mb-4">
                      {order.items?.map((item, i) => (
                        <p key={i} className="text-sm text-gray-200 font-medium border-b border-white/5 pb-1 last:border-0">{item}</p>
                      ))}
                   </div>
                   <button 
                     onClick={() => updateStatus(order.id, 'PREPARING')}
                     className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-widest rounded-lg transition-colors shadow-lg"
                   >
                     Start Preparing
                   </button>
                </div>
              ))}
              {orders.filter(o => !o.status || o.status === 'PENDING').length === 0 && (
                  <div className="text-center py-12 text-gray-600 text-sm italic">No pending orders</div>
              )}
            </div>
          </div>

          {/* COLUMN: PREPARING */}
          <div className="w-80 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-bold text-gray-400 uppercase tracking-widest text-sm flex items-center gap-2">
                <ChefHat size={16} /> Preparing
              </h3>
              <span className="bg-yellow-500/20 text-yellow-400 text-xs font-bold px-2 py-1 rounded-full">
                {orders.filter(o => o.status === 'PREPARING').length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {orders.filter(o => o.status === 'PREPARING').map(order => (
                <div key={order.id} className={`p-4 rounded-xl border border-white/5 shadow-lg relative ${getStatusColor('PREPARING')}`}>
                   <div className="flex justify-between items-start mb-3">
                      <span className="text-2xl font-mono font-bold text-white">#{order.id.slice(-4).toUpperCase()}</span>
                      <span className="text-xs text-yellow-300 font-mono">+{getElapsedMinutes(order.timestamp)}m</span>
                   </div>
                   <div className="space-y-1 mb-4 opacity-80">
                      {order.items?.map((item, i) => (
                        <p key={i} className="text-sm text-gray-200 border-b border-white/5 pb-1 last:border-0">{item}</p>
                      ))}
                   </div>
                   <div className="flex gap-2">
                        <button 
                            onClick={() => updateStatus(order.id, 'PENDING')}
                            className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors group"
                            title="Return to Pending"
                        >
                            <RotateCcw size={16} className="group-hover:-rotate-90 transition-transform" />
                        </button>
                        <button 
                            onClick={() => updateStatus(order.id, 'READY')}
                            className="flex-1 py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold text-xs uppercase tracking-widest rounded-lg transition-colors shadow-lg"
                        >
                            Mark Ready
                        </button>
                   </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUMN: READY */}
          <div className="w-80 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h3 className="font-bold text-gray-400 uppercase tracking-widest text-sm flex items-center gap-2">
                <CheckCircle2 size={16} /> Ready for Pickup
              </h3>
              <span className="bg-green-500/20 text-green-400 text-xs font-bold px-2 py-1 rounded-full">
                {orders.filter(o => o.status === 'READY').length}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {orders.filter(o => o.status === 'READY').map(order => (
                <div key={order.id} className={`p-4 rounded-xl border border-white/5 shadow-lg relative ${getStatusColor('READY')}`}>
                   <div className="flex justify-between items-start mb-3">
                      <span className="text-2xl font-mono font-bold text-white">#{order.id.slice(-4).toUpperCase()}</span>
                      <span className="text-xs text-green-300 font-mono">{formatTime(order.timestamp)}</span>
                   </div>
                   <div className="space-y-1 mb-4 opacity-60">
                      {order.items?.map((item, i) => (
                        <p key={i} className="text-sm text-gray-200">{item}</p>
                      ))}
                   </div>
                   <div className="flex gap-2">
                        <button 
                            onClick={() => updateStatus(order.id, 'PREPARING')}
                            className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors group"
                            title="Return to Preparing"
                        >
                            <RotateCcw size={16} className="group-hover:-rotate-90 transition-transform" />
                        </button>
                        <button 
                            onClick={() => updateStatus(order.id, 'COMPLETED')}
                            className="flex-1 py-3 bg-green-700 hover:bg-green-600 text-white font-bold text-xs uppercase tracking-widest rounded-lg transition-colors shadow-lg"
                        >
                            Complete Order
                        </button>
                   </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default KitchenDisplay;
