
import React, { useState } from 'react';
import { Reward, User } from '../types';
import { Gift, Lock, ChevronDown, ChevronUp, Clock, Sparkles, Loader2, Share2, Copy, ThumbsUp, CheckCircle2, TrendingUp } from 'lucide-react';
import { getRewardDetails } from '../services/geminiService';

interface RewardListProps {
  points: number;
  onRedeem: (reward: Reward) => void;
  rewards: Reward[];
  user: User;
  language: 'en' | 'de';
  onGoogleReview: () => void;
  onReferral: () => void;
  hasReviewed: boolean;
}

const RewardList: React.FC<RewardListProps> = ({ 
  points, 
  onRedeem, 
  rewards, 
  user, 
  language,
  onGoogleReview, 
  onReferral, 
  hasReviewed 
}) => {
  const [activeTab, setActiveTab] = useState<'redeem' | 'earn'>('redeem');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, { story: string, visualKeywords: string[] }>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Local translations
  const t = {
    redeem: language === 'en' ? 'Redeem' : 'Einlösen',
    earn: language === 'en' ? 'Earn Stars' : 'Sterne verdienen',
    balance: language === 'en' ? 'Stars' : 'Sterne',
    expires_in: language === 'en' ? 'Expires in' : 'Läuft ab in',
    expired: language === 'en' ? 'Expired' : 'Abgelaufen',
    need_more: language === 'en' ? 'Need more stars' : 'Brauche mehr Sterne',
    redeem_now: language === 'en' ? 'Redeem Now' : 'Jetzt einlösen',
    origin_story: language === 'en' ? 'Origin Story' : 'Herkunft',
    referral_title: language === 'en' ? 'Refer a Friend' : 'Freunde werben',
    referral_desc: language === 'en' ? 'Get 5 stars for every friend who joins!' : 'Erhalte 5 Sterne für jeden geworbenen Freund!',
    copy: language === 'en' ? 'Copy Code' : 'Code kopieren',
    review_title: language === 'en' ? 'Rate us on Google' : 'Bewerte uns auf Google',
    review_desc: language === 'en' ? 'Leave a 5-star review and get 10 bonus stars!' : 'Gib uns 5 Sterne und erhalte 10 Bonus-Sterne!',
    write_review: language === 'en' ? 'Write Review' : 'Bewertung schreiben',
    reviewed: language === 'en' ? 'Reviewed' : 'Bewertet',
    register_desc: language === 'en' ? 'Sign up to unlock rewards and secure your stars.' : 'Registriere dich, um Sterne zu sichern.',
  };

  const handleExpand = async (reward: Reward) => {
    if (expandedId === reward.id) {
      setExpandedId(null);
      return;
    }

    setExpandedId(reward.id);

    if (!details[reward.id]) {
        setLoadingId(reward.id);
        try {
            const data = await getRewardDetails(reward.title);
            setDetails(prev => ({ ...prev, [reward.id]: data }));
        } catch (e) {
            console.error(e instanceof Error ? e.message : String(e));
        } finally {
            setLoadingId(null);
        }
    }
  };

  const renderRedeem = () => (
    <div className="animate-fade-in grid grid-cols-1 md:grid-cols-2 gap-4">
        {rewards.map((reward) => {
        const isLocked = points < reward.cost;
        const isExpanded = expandedId === reward.id;
        
        let expirationNode = null;
        let isExpired = false;
        
        if (reward.expirationDate) {
            const daysUntil = Math.ceil((new Date(reward.expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
            if (daysUntil <= 0) {
                 isExpired = true;
                 expirationNode = (
                    <div className="flex items-center gap-1 text-gray-500 bg-black/40 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider mt-1 w-fit border border-white/5">
                        <span>{t.expired}</span>
                    </div>
                );
            } else if (daysUntil <= 7) {
                expirationNode = (
                    <div className="flex items-center gap-1 text-red-400 bg-red-900/10 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-red-500/20 mt-1 w-fit animate-pulse">
                        <Clock size={10} />
                        <span>{t.expires_in} {daysUntil} d</span>
                    </div>
                );
            }
        }

        const isRedeemDisabled = isLocked || isExpired;

        return (
          <div 
            key={reward.id} 
            className={`
                relative overflow-hidden transition-all duration-300 rounded-2xl border flex flex-col
                ${isLocked || isExpired ? 'bg-white/5 border-white/5 opacity-80' : 'bg-[#0a0a0a] border-white/10 hover:border-[var(--primary-color)]/30'}
                ${isExpanded ? 'ring-1 ring-[var(--primary-color)]/30 shadow-2xl col-span-1 md:col-span-2' : ''}
            `}
          >
            <div 
                className="p-4 flex gap-5 cursor-pointer relative z-10 items-center"
                onClick={() => handleExpand(reward)}
            >
                {/* Image */}
                <div className="w-20 h-20 bg-black rounded-xl shrink-0 overflow-hidden relative border border-white/10 shadow-lg">
                   <img src={reward.image} alt={reward.title} className={`w-full h-full object-cover transition-all duration-700 ${isLocked || isExpired ? 'grayscale opacity-50' : 'group-hover:scale-110'}`} />
                   {(isLocked || isExpired) && (
                     <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-[1px]">
                        <Lock size={20} className="text-gray-400" />
                     </div>
                   )}
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col justify-center">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className={`font-serif font-bold text-lg ${isLocked || isExpired ? 'text-gray-500' : 'text-white'}`}>{reward.title}</h3>
                            <p className="text-xs text-gray-500 leading-snug line-clamp-2 mt-1 font-light">{reward.description}</p>
                            {expirationNode}
                        </div>
                        <div className="text-center ml-2 flex flex-col items-end">
                             <div className={`text-xl font-serif font-bold ${isLocked || isExpired ? 'text-gray-600' : 'text-[var(--primary-color)]'}`}>{reward.cost}</div>
                             <div className="text-[8px] text-gray-600 font-bold uppercase tracking-widest">{t.balance}</div>
                        </div>
                    </div>
                </div>
                
                {/* Chevron */}
                <div className="flex items-center justify-center pl-2 text-gray-600">
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
            </div>

            {/* Expanded Details */}
            {isExpanded && (
                <div className="px-5 pb-5 pt-0 animate-fade-in mt-2 relative z-10 flex-1">
                    <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent mb-4"></div>
                    <div className="space-y-4">
                        {loadingId === reward.id ? (
                            <div className="flex items-center justify-center py-6 text-[var(--primary-color)]">
                                <Loader2 size={24} className="animate-spin" />
                            </div>
                        ) : details[reward.id] ? (
                            <>
                                <div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <Sparkles size={14} className="text-[var(--primary-color)]" />
                                        <p className="text-[10px] text-[var(--primary-color)] font-bold uppercase tracking-widest">{t.origin_story}</p>
                                    </div>
                                    <p className="text-sm text-gray-300 leading-relaxed italic border-l-2 border-[var(--primary-color)]/30 pl-4 py-1">
                                        "{details[reward.id].story}"
                                    </p>
                                </div>
                                
                                {details[reward.id].visualKeywords && (
                                    <div className="flex flex-wrap gap-2">
                                        {details[reward.id].visualKeywords.map((k, i) => (
                                            <span key={i} className="text-[9px] px-2 py-1 rounded bg-white/5 text-gray-400 border border-white/5 uppercase tracking-wide">
                                                {k}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : null}

                        <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                if (!isRedeemDisabled) onRedeem(reward);
                            }}
                            disabled={isRedeemDisabled}
                            className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 transition-all ${
                                isRedeemDisabled 
                                ? 'bg-white/5 text-gray-600 cursor-not-allowed border border-white/5' 
                                : 'bg-[var(--primary-color)] text-black hover:opacity-90 active:scale-95 shadow-[0_0_30px_rgba(var(--primary-rgb),0.2)]'
                            }`}
                        >
                            <Gift size={16} />
                            {isExpired 
                                ? t.expired 
                                : isLocked 
                                    ? `${t.need_more} (${reward.cost - points})` 
                                    : t.redeem_now
                            }
                        </button>
                    </div>
                </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const renderEarn = () => (
      <div className="animate-fade-in grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Referral Card */}
          <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] border border-white/10 rounded-2xl p-6 relative overflow-hidden group hover:border-purple-500/30 transition-colors h-full flex flex-col justify-between">
              <div className="absolute -top-4 -right-4 p-3 opacity-5 group-hover:opacity-10 transition-opacity rotate-12">
                  <Share2 size={120} className="text-purple-500" />
              </div>
              <div className="relative z-10">
                  <h3 className="text-white font-serif text-xl flex items-center gap-2">
                      <Share2 size={20} className="text-purple-400" />
                      {t.referral_title}
                  </h3>
                  <p className="text-gray-400 text-sm mt-2 mb-6 leading-relaxed max-w-[90%] font-light">
                      {t.referral_desc}
                  </p>
                  
                  {user.isRegistered ? (
                      <div className="flex gap-2">
                        <div className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-4 text-sm font-mono text-gray-300 flex items-center tracking-wider">
                            BEAN-{user.id.slice(-4)}
                        </div>
                        <button 
                            onClick={onReferral}
                            className="bg-purple-900/40 text-purple-200 border border-purple-500/30 px-6 rounded-xl hover:bg-purple-900/60 font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition-all"
                        >
                            <Copy size={16} />
                            {t.copy}
                        </button>
                      </div>
                  ) : (
                      <div className="bg-purple-900/10 border border-purple-500/10 rounded-xl p-4">
                          <p className="text-purple-300 text-xs text-center">{t.register_desc}</p>
                      </div>
                  )}
              </div>
          </div>

          {/* Review Card */}
          <div className="bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a] border border-white/10 rounded-2xl p-6 relative overflow-hidden group hover:border-blue-500/30 transition-colors h-full flex flex-col justify-between">
              <div className="absolute -top-4 -right-4 p-3 opacity-5 group-hover:opacity-10 transition-opacity rotate-12">
                  <ThumbsUp size={120} className="text-blue-500" />
              </div>
              <div className="relative z-10">
                  <h3 className="text-white font-serif text-xl flex items-center gap-2">
                      <ThumbsUp size={20} className="text-blue-400" />
                      {t.review_title}
                  </h3>
                  <p className="text-gray-400 text-sm mt-2 mb-6 leading-relaxed max-w-[90%] font-light">
                      {t.review_desc}
                  </p>
                  
                  {hasReviewed ? (
                     <button disabled className="w-full bg-green-900/20 text-green-400 border border-green-500/30 py-4 rounded-xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 cursor-default">
                         <CheckCircle2 size={16} />
                         {t.reviewed}
                     </button>
                  ) : (
                    <button 
                        onClick={onGoogleReview}
                        className="w-full bg-blue-900/30 text-blue-200 border border-blue-500/30 py-4 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-blue-900/50 transition-colors flex items-center justify-center gap-2"
                    >
                        <ThumbsUp size={16} />
                        {t.write_review}
                    </button>
                  )}
              </div>
          </div>
          
           {/* Tier Progress Hint */}
           <div className="bg-[#0a0a0a] border border-white/5 rounded-2xl p-5 flex items-center gap-4 col-span-1 md:col-span-2">
               <div className="w-10 h-10 rounded-full bg-[var(--primary-color)]/10 flex items-center justify-center text-[var(--primary-color)]">
                   <TrendingUp size={20} />
               </div>
               <div>
                   <p className="text-white font-bold text-sm font-serif">Next Tier: {user.tier === 'SILVER' ? 'Gold' : (user.tier === 'GOLD' ? 'Platinum' : 'Max Level')}</p>
                   <p className="text-gray-500 text-xs mt-0.5">Keep earning to unlock exclusive card designs.</p>
               </div>
           </div>

      </div>
  );

  return (
    <div className="px-6 pb-32 space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-white font-serif tracking-tight">{t.earn} / {t.redeem}</h2>
        <div className="bg-white/5 px-4 py-1.5 rounded-full border border-white/10 flex items-center gap-2">
            <span className="text-[var(--primary-color)] font-bold text-sm">{points} {t.balance}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-white/5 rounded-xl border border-white/10 relative">
          <button 
            onClick={() => setActiveTab('redeem')}
            className={`flex-1 py-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all relative z-10 ${activeTab === 'redeem' ? 'text-black' : 'text-gray-500 hover:text-white'}`}
          >
              {t.redeem}
          </button>
          <button 
            onClick={() => setActiveTab('earn')}
            className={`flex-1 py-3 rounded-lg text-xs font-bold uppercase tracking-widest transition-all relative z-10 ${activeTab === 'earn' ? 'text-black' : 'text-gray-500 hover:text-white'}`}
          >
              {t.earn}
          </button>
          
          {/* Sliding Background */}
          <div 
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[var(--primary-color)] rounded-lg transition-transform duration-300 ease-in-out ${activeTab === 'earn' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-1'}`}
          />
      </div>

      {activeTab === 'redeem' ? renderRedeem() : renderEarn()}
      
    </div>
  );
};

export default RewardList;
