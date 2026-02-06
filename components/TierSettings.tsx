
import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { TierSystemConfig } from '../types';

interface TierSettingsProps {
  config: TierSystemConfig;
  onSave: (config: TierSystemConfig) => void;
}

const TierSettings: React.FC<TierSettingsProps> = ({ config, onSave }) => {
  const [localConfig, setLocalConfig] = useState<TierSystemConfig>(config);
  const [expandedTier, setExpandedTier] = useState<string | null>('GOLD');
  const [newBenefit, setNewBenefit] = useState('');

  // Sync if parent config changes
  useEffect(() => {
    if (config) {
        setLocalConfig(config);
    }
  }, [config]);

  const handleUpdate = (tier: keyof TierSystemConfig, field: string, value: any) => {
    setLocalConfig(prev => ({
        ...prev,
        [tier]: {
            ...prev[tier],
            [field]: value
        }
    }));
  };

  const addBenefit = (tier: keyof TierSystemConfig) => {
      if (!newBenefit.trim()) return;
      const currentBenefits = localConfig[tier].benefits || [];
      handleUpdate(tier, 'benefits', [...currentBenefits, newBenefit.trim()]);
      setNewBenefit('');
  };

  const removeBenefit = (tier: keyof TierSystemConfig, index: number) => {
      const currentBenefits = localConfig[tier].benefits || [];
      handleUpdate(tier, 'benefits', currentBenefits.filter((_, i) => i !== index));
  };

  if (!localConfig) return null;

  return (
    <div className="bg-[#111] p-6 rounded-2xl border border-white/5 space-y-6">
        <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold font-serif text-white">Loyalty Tiers</h3>
            <button 
                onClick={() => onSave(localConfig)}
                className="bg-[var(--primary-color)] text-black px-4 py-2 rounded-xl font-bold uppercase tracking-widest text-xs hover:brightness-110 flex items-center gap-2"
            >
                <Save size={16} /> Save Changes
            </button>
        </div>

        {/* Tiers List */}
        <div className="space-y-4">
            {(['SILVER', 'GOLD', 'PLATINUM'] as const).map(tier => (
                <div key={tier} className={`border rounded-xl transition-all ${expandedTier === tier ? 'border-white/20 bg-white/5' : 'border-white/5 bg-black'}`}>
                    <div 
                        className="p-4 flex items-center justify-between cursor-pointer"
                        onClick={() => setExpandedTier(expandedTier === tier ? null : tier)}
                    >
                        <div className="flex items-center gap-4">
                            <div 
                                className="w-4 h-4 rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)]" 
                                style={{ backgroundColor: localConfig[tier].color }}
                            ></div>
                            <span className="font-bold text-white tracking-widest">{tier}</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <span className="text-xs text-gray-500 font-mono">{localConfig[tier].threshold} Stars</span>
                            {expandedTier === tier ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
                        </div>
                    </div>

                    {expandedTier === tier && (
                        <div className="p-4 pt-0 border-t border-white/5 mt-2 space-y-4 animate-fade-in">
                            <div className="grid grid-cols-2 gap-4 mt-4">
                                <div>
                                    <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-1">Threshold (Stars)</label>
                                    <input 
                                        type="number" 
                                        value={localConfig[tier].threshold}
                                        onChange={(e) => handleUpdate(tier, 'threshold', parseInt(e.target.value) || 0)}
                                        className="w-full bg-black border border-white/10 rounded-lg p-2 text-white text-sm outline-none focus:border-[var(--primary-color)]"
                                        disabled={tier === 'SILVER'} // Silver is usually base 0
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-1">Color (Hex)</label>
                                    <div className="flex gap-2">
                                        <input 
                                            type="color" 
                                            value={localConfig[tier].color}
                                            onChange={(e) => handleUpdate(tier, 'color', e.target.value)}
                                            className="h-9 w-9 rounded overflow-hidden cursor-pointer border-none bg-transparent"
                                        />
                                        <input 
                                            type="text" 
                                            value={localConfig[tier].color}
                                            onChange={(e) => handleUpdate(tier, 'color', e.target.value)}
                                            className="flex-1 bg-black border border-white/10 rounded-lg p-2 text-white text-sm outline-none focus:border-[var(--primary-color)] font-mono"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] text-gray-500 uppercase tracking-widest block mb-2">Benefits</label>
                                <div className="space-y-2">
                                    {localConfig[tier].benefits.map((benefit, idx) => (
                                        <div key={idx} className="flex items-center justify-between bg-black/40 p-2 rounded-lg border border-white/5">
                                            <span className="text-sm text-gray-300">{benefit}</span>
                                            <button onClick={() => removeBenefit(tier, idx)} className="text-gray-600 hover:text-red-400">
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2 mt-2">
                                    <input 
                                        placeholder="Add benefit..." 
                                        value={newBenefit}
                                        onChange={e => setNewBenefit(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && addBenefit(tier)}
                                        className="flex-1 bg-black border border-white/10 rounded-lg p-2 text-white text-sm outline-none focus:border-[var(--primary-color)]"
                                    />
                                    <button onClick={() => addBenefit(tier)} className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-lg">
                                        <Plus size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    </div>
  );
};

export default TierSettings;
