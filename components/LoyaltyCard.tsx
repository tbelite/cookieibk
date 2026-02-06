import React from 'react';
import { Award, Lock } from 'lucide-react';
import { MembershipTier } from '../types';

interface Milestone {
  value: number;
  label: string;
}

interface LoyaltyCardProps {
  stars: number;
  tier: MembershipTier;
  maxStars?: number;
  storeName: string;
  milestones?: Milestone[];
}

const LoyaltyCard: React.FC<LoyaltyCardProps> = ({ 
  stars, 
  tier, 
  maxStars = 100, 
  storeName,
  milestones = [
    { value: 50, label: 'Espresso' },
    { value: 150, label: 'Cookie Box' },
    { value: 300, label: 'VIP Lunch' }
  ]
}) => {
  
  const percentage = Math.min((stars / maxStars) * 100, 100);

  // Dynamic Styles based on Tier
  const getTierStyles = () => {
    switch (tier) {
      case 'PLATINUM':
        return {
          bg: 'bg-gradient-to-br from-[#2c3e50] via-[#000000] to-[#2c3e50]',
          border: 'border-blue-400/30',
          text: 'text-blue-200',
          accent: 'bg-blue-400',
          track: 'bg-blue-900/30',
          fill: 'bg-blue-400',
          glow: 'shadow-[0_0_40px_rgba(96,165,250,0.2)]'
        };
      case 'GOLD':
        return {
          bg: 'bg-gradient-to-br from-[#433520] via-[#000000] to-[#433520]',
          border: 'border-yellow-500/30',
          text: 'text-yellow-200',
          accent: 'bg-yellow-500',
          track: 'bg-yellow-900/30',
          fill: 'bg-yellow-500',
          glow: 'shadow-[0_0_40px_rgba(234,179,8,0.2)]'
        };
      default: // SILVER
        return {
          bg: 'bg-gradient-to-br from-[#2a2a2a] via-[#000000] to-[#2a2a2a]',
          border: 'border-gray-400/30',
          text: 'text-gray-200',
          accent: 'bg-white',
          track: 'bg-gray-700/30',
          fill: 'bg-white',
          glow: 'shadow-[0_0_40px_rgba(255,255,255,0.1)]'
        };
    }
  };

  const style = getTierStyles();

  // Calculate next milestone
  const nextMilestone = milestones.find(m => m.value > stars);

  return (
    <div className="w-full max-w-md mx-auto perspective group cursor-pointer">
      <div 
        className={`
          relative w-full aspect-[1.586/1] rounded-[2rem] overflow-hidden 
          transition-all duration-700 transform group-hover:scale-[1.02] group-hover:rotate-x-2
          ${style.bg} border ${style.border} ${style.glow} shadow-2xl
        `}
      >
        {/* Noise Texture Overlay */}
        <div className="absolute inset-0 opacity-20 pointer-events-none mix-blend-overlay" 
             style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='1'/%3E%3C/svg%3E")` }} 
        />

        {/* Dynamic Sheen Effect */}
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

        <div className="absolute inset-0 p-8 flex flex-col justify-between z-10">
          
          {/* Header */}
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl md:text-3xl font-serif font-bold tracking-tight text-white drop-shadow-lg">{storeName}</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-[10px] font-sans font-bold tracking-[0.3em] uppercase ${style.text} opacity-80`}>
                  {tier} Member
                </span>
                <div className={`h-[1px] w-8 ${style.accent} opacity-50`}></div>
              </div>
            </div>
            <div className="flex flex-col items-end">
                <span className="text-5xl font-serif text-white drop-shadow-md leading-none">{stars}</span>
                <span className={`text-[9px] uppercase tracking-widest ${style.text} opacity-80 mt-1`}>Current Balance</span>
            </div>
          </div>

          {/* Main Visual: Progress Bar */}
          <div className="flex-1 flex items-center w-full">
            <div className="relative w-full mt-4">
                {/* Background Track */}
                <div className={`w-full h-1.5 rounded-full ${style.track}`}></div>
                
                {/* Fill Bar */}
                <div 
                    className={`absolute top-0 left-0 h-1.5 rounded-full ${style.fill} shadow-[0_0_15px_rgba(255,255,255,0.8)] transition-all duration-1000 ease-out`}
                    style={{ width: `${percentage}%` }}
                ></div>

                {/* Milestones */}
                {milestones.map((m) => {
                    const mPos = (m.value / maxStars) * 100;
                    const isReached = stars >= m.value;
                    
                    return (
                        <div 
                            key={m.value} 
                            className="absolute top-1/2 -translate-y-1/2 flex flex-col items-center group/marker"
                            style={{ left: `${mPos}%` }}
                        >
                            {/* Marker Dot */}
                            <div 
                                className={`
                                    w-3 h-3 rounded-full border-2 transition-all duration-500 z-10
                                    ${isReached 
                                        ? `${style.fill} border-white shadow-[0_0_10px_rgba(255,255,255,0.8)] scale-125` 
                                        : 'bg-[#111] border-gray-600'}
                                `}
                            >
                            </div>
                        </div>
                    )
                })}
            </div>
          </div>

          {/* Footer Info */}
          <div className="flex justify-between items-end">
            <div>
               {nextMilestone ? (
                   <div className="flex items-center gap-2">
                       <div className={`w-6 h-6 rounded-full border border-dashed border-white/30 flex items-center justify-center ${style.text}`}>
                           <Lock size={10} />
                       </div>
                       <div>
                           <p className="text-[9px] text-gray-400 uppercase tracking-widest">Next Reward</p>
                           <p className="text-sm font-bold text-white">{nextMilestone.label}</p>
                       </div>
                   </div>
               ) : (
                   <div className="flex items-center gap-2">
                       <div className={`w-6 h-6 rounded-full border border-white/30 flex items-center justify-center ${style.text}`}>
                           <Award size={12} />
                       </div>
                       <div>
                           <p className="text-[9px] text-gray-400 uppercase tracking-widest">Status</p>
                           <p className="text-sm font-bold text-white">Max Level</p>
                       </div>
                   </div>
               )}
            </div>
            
            <div className="text-right">
               <p className="text-[9px] text-gray-500 uppercase tracking-widest font-sans mb-1">ID Code</p>
               <div className="font-mono text-xs text-gray-400 tracking-wider">8821 • 9920</div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoyaltyCard;