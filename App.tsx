import React, { useState, useEffect } from 'react';
import { ScreenName, UserProfile, Benefit, ClarificationRequest, HistoryItem } from './types';
import * as GeminiService from './services/geminiService';

// --- Helper Functions ---
const shareContent = async (title: string, text: string, url: string) => {
  const content = `${title}\n${text}\n${url || ''}`;
  if (navigator.share) {
    try {
      await navigator.share({ title, text: content });
    } catch (err) {
      console.log("Error sharing:", err);
    }
  } else {
    navigator.clipboard.writeText(content);
    alert("Copied to clipboard!");
  }
};

const getProviderColor = (type: string) => {
    switch(type) {
        case 'Government': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
        case 'Private': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
        case 'NGO': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300';
        case 'Community': return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
        default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
};

const isValidUrl = (url: string) => {
    try {
        new URL(url);
        return url.startsWith('http');
    } catch (_) {
        return false;
    }
};

// --- Shared Components ---

interface BenefitCardProps {
  benefit: Benefit;
  onClick: () => void;
  isSaved: boolean;
  onToggleSave: (b: Benefit) => void;
}

// Explicitly type as React.FC to handle 'key' prop correctly in TS
const BenefitCard: React.FC<BenefitCardProps> = ({ benefit, onClick, isSaved, onToggleSave }) => (
  <article 
    onClick={onClick}
    className="bg-white dark:bg-card-dark rounded-xl p-4 border border-gray-100 dark:border-gray-800 active:scale-[0.98] transition-all cursor-pointer relative shadow-sm group"
  >
    <div className="flex justify-between items-start mb-2">
      <h4 className="font-bold text-base leading-snug pr-8 text-text-main-light dark:text-text-main-dark">{benefit.title}</h4>
      <button 
        onClick={(e) => { e.stopPropagation(); onToggleSave(benefit); }}
        className="absolute right-4 top-4 text-gray-400 hover:text-primary transition-colors p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/10"
      >
        <span className={`material-symbols-outlined ${isSaved ? 'icon-filled text-primary' : ''}`}>
          {isSaved ? 'bookmark' : 'bookmark_border'}
        </span>
      </button>
    </div>
    <p className="text-text-sub-light text-sm mb-3 line-clamp-2">{benefit.description}</p>
    
    <div className="flex flex-wrap gap-2 items-center">
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${getProviderColor(benefit.providerType)}`}>
          {benefit.providerType}
      </span>
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          {benefit.sourceOrganization}
      </span>
    </div>
  </article>
);

const BenefitListGrouped = ({ benefits, onSelect, savedBenefits, onToggleSave }: any) => {
  const categories = [
    "Finance & Money", "Food & Daily Needs", "Health & Medical", "Household & Living",
    "Education & Skills", "Technology & Internet", "Travel & Mobility",
    "Jobs & Income Support", "Emergency & Legal Help"
  ];

  const groupedBenefits = categories.reduce((acc, cat) => {
    acc[cat] = benefits.filter((b: Benefit) => b.category === cat);
    return acc;
  }, {} as Record<string, Benefit[]>);
  
  const uncategorized = benefits.filter((b: Benefit) => !categories.includes(b.category));
  if (uncategorized.length > 0) {
      groupedBenefits["Other Support"] = uncategorized;
      categories.push("Other Support");
  }

  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  useEffect(() => {
    const firstWithItems = categories.find(c => groupedBenefits[c]?.length > 0);
    if (firstWithItems && !expandedCat) setExpandedCat(firstWithItems);
  }, [benefits]);

  const toggleCategory = (cat: string) => {
    setExpandedCat(expandedCat === cat ? null : cat);
  };

  return (
    <div className="space-y-3 pb-24">
      {categories.map((cat) => {
        const items = groupedBenefits[cat] || [];
        if (items.length === 0) return null;

        const isExpanded = expandedCat === cat;

        return (
          <div key={cat} className="bg-white dark:bg-card-dark rounded-2xl overflow-hidden shadow-sm transition-all border border-gray-100 dark:border-gray-800">
            <button 
                onClick={() => toggleCategory(cat)}
                className="w-full flex items-center justify-between p-4 bg-white dark:bg-card-dark hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
            >
                <div className="flex items-center gap-3">
                     <div className={`size-10 rounded-full flex items-center justify-center ${isExpanded ? 'bg-primary text-white' : 'bg-primary/10 text-primary'}`}>
                         <span className="material-symbols-outlined">
                            {cat.includes("Finance") ? "payments" : 
                             cat.includes("Food") ? "restaurant" :
                             cat.includes("Health") ? "medical_services" :
                             cat.includes("Education") ? "school" :
                             cat.includes("Tech") ? "wifi" :
                             cat.includes("Job") ? "work" : "category"}
                         </span>
                     </div>
                     <div className="text-left">
                         <h3 className="font-bold text-md text-text-main-light dark:text-text-main-dark">{cat}</h3>
                         <p className="text-xs text-text-sub-light">{items.length} items</p>
                     </div>
                </div>
                <span className={`material-symbols-outlined text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}>expand_more</span>
            </button>

            {isExpanded && (
                <div className="p-2 pt-0 space-y-2 pb-4 bg-gray-50/50 dark:bg-white/5">
                    {items.map((benefit: Benefit) => (
                         <BenefitCard 
                            key={benefit.id} 
                            benefit={benefit} 
                            onClick={() => onSelect(benefit)} 
                            isSaved={savedBenefits.some((sb: Benefit) => sb.id === benefit.id)}
                            onToggleSave={onToggleSave}
                         />
                    ))}
                </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// --- Screens ---

const Splash = () => (
    <div className="flex flex-col h-full items-center justify-center animate-pulse-slow">
         <span className="material-symbols-outlined text-primary text-[120px]">volunteer_activism</span>
         <h1 className="text-4xl font-extrabold text-primary mb-2">FreeHi</h1>
    </div>
);

const BottomNav = ({ screen, setScreen }: { screen: ScreenName, setScreen: (s: ScreenName) => void }) => {
    const navItems = [
        { id: ScreenName.INPUT, icon: 'search', label: 'Search' },
        { id: ScreenName.SAVED, icon: 'bookmarks', label: 'Saved' },
        { id: ScreenName.HISTORY, icon: 'history', label: 'History' },
        { id: ScreenName.PROFILE, icon: 'person', label: 'Profile' },
    ];

    return (
        <nav className="absolute bottom-0 w-full bg-white dark:bg-card-dark border-t border-gray-200 dark:border-gray-800 py-2 px-6 flex justify-between z-30 shadow-lg">
            {navItems.map(item => (
                <button 
                    key={item.id}
                    onClick={() => setScreen(item.id)}
                    className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${screen === item.id ? 'text-primary' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                >
                    <span className={`material-symbols-outlined ${screen === item.id ? 'icon-filled' : ''}`}>{item.icon}</span>
                    <span className="text-[10px] font-bold">{item.label}</span>
                </button>
            ))}
        </nav>
    );
};

const InputScreen = ({ onSubmit, profile }: { onSubmit: (text: string) => void, profile: UserProfile | null }) => {
  const [text, setText] = useState('');
  
  return (
    <div className="flex flex-col h-full p-6 pb-24">
      <header className="flex items-center gap-2 mb-6">
        <div className="size-8 rounded-full bg-primary flex items-center justify-center text-white shadow-lg">
          <span className="material-symbols-outlined text-sm">auto_awesome</span>
        </div>
        <h1 className="font-extrabold text-xl">FreeHi Assistant</h1>
      </header>

      <div className="flex-1 flex flex-col overflow-y-auto no-scrollbar">
        <h2 className="text-3xl font-extrabold leading-tight mb-2">
            {profile ? `Hi, I remember you.` : "Hello!"}
        </h2>
        <p className="text-text-sub-light mb-6 text-lg">
            {profile ? "Any new needs or changes today?" : "Tell me about yourself to find free help."}
        </p>

        <div className="relative flex-1 min-h-[200px] bg-white dark:bg-card-dark rounded-2xl border-0 shadow-sm focus-within:shadow-md focus-within:ring-2 focus-within:ring-primary/50 transition-all p-4">
          <textarea 
            className="w-full h-full bg-transparent border-none resize-none text-lg outline-none placeholder:text-gray-400 dark:placeholder:text-gray-600"
            placeholder={profile ? "e.g., I lost my job, or I need medical help..." : "e.g., I am a 20yr old student in Mumbai..."}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        
        <div className="mt-4 flex flex-wrap gap-2">
           {['Free Courses', 'Medical Aid', 'Food Ration', 'Job Support'].map(tag => (
             <button key={tag} onClick={() => setText(prev => prev + (prev ? ' ' : '') + tag)} className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-sm font-semibold rounded-full transition-colors">
               {tag}
             </button>
           ))}
        </div>
      </div>

      <button 
          onClick={() => text.length > 3 && onSubmit(text)}
          disabled={text.length <= 3}
          className="mt-4 w-full h-14 bg-primary disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-dark text-white font-bold text-lg rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          Find Benefits <span className="material-symbols-outlined">search</span>
      </button>
    </div>
  );
};

const SavedScreen = ({ savedBenefits, onSelect, onToggleSave }: any) => (
    <div className="flex flex-col h-full">
        <header className="px-6 pt-6 pb-2">
           <h1 className="text-2xl font-extrabold">Saved Benefits</h1>
           <p className="text-text-sub-light text-sm">{savedBenefits.length} items saved for later</p>
        </header>
        <div className="flex-1 overflow-y-auto px-4 no-scrollbar mt-2">
            {savedBenefits.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center opacity-50">
                    <span className="material-symbols-outlined text-6xl mb-2">bookmark_border</span>
                    <p>No saved items yet.</p>
                </div>
            ) : (
                <BenefitListGrouped 
                    benefits={savedBenefits} 
                    onSelect={onSelect} 
                    savedBenefits={savedBenefits} 
                    onToggleSave={onToggleSave} 
                />
            )}
        </div>
    </div>
);

const HistoryScreen = ({ history, onLoadHistoryItem }: { history: HistoryItem[], onLoadHistoryItem: (item: HistoryItem) => void }) => (
    <div className="flex flex-col h-full">
        <header className="px-6 pt-6 pb-2">
           <h1 className="text-2xl font-extrabold">History</h1>
           <p className="text-text-sub-light text-sm">Your past searches</p>
        </header>
        <div className="flex-1 overflow-y-auto px-4 pb-24 no-scrollbar mt-4 space-y-4">
            {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center opacity-50">
                    <span className="material-symbols-outlined text-6xl mb-2">history</span>
                    <p>No search history yet.</p>
                </div>
            ) : (
                history.slice().reverse().map(item => (
                    <div 
                        key={item.id} 
                        onClick={() => onLoadHistoryItem(item)}
                        className="bg-white dark:bg-card-dark p-4 rounded-xl border border-gray-100 dark:border-gray-800 active:scale-[0.98] transition-all cursor-pointer"
                    >
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
                                {new Date(item.timestamp).toLocaleDateString()}
                            </span>
                            <span className="text-xs text-gray-400">{item.benefits.length} results</span>
                        </div>
                        <p className="font-medium text-lg line-clamp-2">"{item.query}"</p>
                    </div>
                ))
            )}
        </div>
    </div>
);

const ProfileScreen = ({ profile, onEdit, onSave }: { profile: UserProfile | null, onEdit: () => void, onSave: (p: UserProfile) => void }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState<UserProfile>(profile || {
        rawText: '',
        detectedLanguage: 'en',
        specialConditions: [],
        missingInfo: undefined
    });

    useEffect(() => {
        if (profile) setFormData(profile);
    }, [profile]);

    const handleSave = () => {
        onSave(formData);
        setIsEditing(false);
    };

    const handleChange = (field: keyof UserProfile, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <div className="flex flex-col h-full">
            <header className="px-6 pt-6 pb-2 flex justify-between items-start">
               <div>
                   <h1 className="text-2xl font-extrabold">Your Profile</h1>
                   <p className="text-text-sub-light text-sm">What AI knows about you</p>
               </div>
               {profile && !isEditing && (
                   <button 
                       onClick={() => setIsEditing(true)} 
                       className="text-primary font-bold text-xs bg-primary/10 px-3 py-1.5 rounded-full flex items-center gap-1"
                   >
                       <span className="material-symbols-outlined text-sm">edit</span> Edit
                   </button>
               )}
            </header>
            
            <div className="flex-1 overflow-y-auto px-6 pb-24 no-scrollbar mt-4">
                {!profile && !isEditing ? (
                    <div className="text-center opacity-50 mt-10">
                        <p className="mb-4">No profile data yet.</p>
                        <button onClick={onEdit} className="text-primary font-bold">Create Profile</button>
                    </div>
                ) : isEditing ? (
                    <div className="space-y-4 pb-4">
                         <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-500 uppercase">Location</label>
                            <div className="flex gap-2">
                                <input 
                                    className="w-1/2 p-3 bg-white dark:bg-card-dark border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.region || ''}
                                    onChange={e => handleChange('region', e.target.value)}
                                    placeholder="City/State"
                                />
                                <input 
                                    className="w-1/2 p-3 bg-white dark:bg-card-dark border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                                    value={formData.country || ''}
                                    onChange={e => handleChange('country', e.target.value)}
                                    placeholder="Country"
                                />
                            </div>
                        </div>

                        {[
                            { label: 'Occupation', key: 'occupation' },
                            { label: 'Age Group', key: 'ageGroup' },
                            { label: 'Gender', key: 'gender' },
                            { label: 'Financial Status', key: 'financialStatus' },
                            { label: 'Tech', key: 'techContext' },
                            { label: 'Language', key: 'detectedLanguage' },
                        ].map((field) => (
                             <div key={field.key} className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">{field.label}</label>
                                <input 
                                    className="w-full p-3 bg-white dark:bg-card-dark border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                                    value={(formData as any)[field.key] || ''}
                                    onChange={e => handleChange(field.key as keyof UserProfile, e.target.value)}
                                />
                             </div>
                        ))}
                         
                         <div className="space-y-1">
                            <label className="text-xs font-bold text-gray-500 uppercase">Special Notes (Comma separated)</label>
                            <input 
                                className="w-full p-3 bg-white dark:bg-card-dark border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                                value={formData.specialConditions?.join(', ') || ''}
                                onChange={e => setFormData({...formData, specialConditions: e.target.value.split(',').map(s => s.trim()).filter(Boolean)})}
                            />
                         </div>

                        <div className="flex gap-3 pt-4">
                            <button onClick={() => { setIsEditing(false); setFormData(profile!); }} className="flex-1 p-3 rounded-xl font-bold bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-300">Cancel</button>
                            <button onClick={handleSave} className="flex-1 p-3 rounded-xl font-bold bg-primary text-white shadow-lg shadow-primary/20">Save</button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="bg-white dark:bg-card-dark rounded-2xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm space-y-4">
                            {[
                                { label: 'Location', val: `${profile!.region || ''}, ${profile!.country || ''}` },
                                { label: 'Status', val: profile!.occupation },
                                { label: 'Age Group', val: profile!.ageGroup },
                                { label: 'Gender', val: profile!.gender },
                                { label: 'Financial', val: profile!.financialStatus },
                                { label: 'Tech', val: profile!.techContext },
                                { label: 'Language', val: profile!.detectedLanguage?.toUpperCase() }
                            ].map((item, i) => item.val && (
                                <div key={i} className="flex justify-between border-b border-gray-100 dark:border-gray-800 pb-2 last:border-0">
                                    <span className="text-gray-400 font-medium">{item.label}</span>
                                    <span className="font-bold text-right">{item.val}</span>
                                </div>
                            ))}
                            
                            {profile!.specialConditions && profile!.specialConditions.length > 0 && (
                                <div className="pt-2">
                                    <span className="text-gray-400 font-medium block mb-2">Special Notes</span>
                                    <div className="flex flex-wrap gap-2">
                                        {profile!.specialConditions.map((c, i) => (
                                            <span key={i} className="px-2 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-lg">{c}</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <button 
                            onClick={onEdit}
                            className="w-full mt-6 bg-gray-100 dark:bg-gray-800 text-text-main-light dark:text-text-main-dark font-bold h-12 rounded-xl flex items-center justify-center gap-2 border border-transparent hover:border-gray-300 dark:hover:border-gray-600 transition-all"
                        >
                            <span className="material-symbols-outlined">chat</span> Update via Chat
                        </button>
                        <p className="text-center text-xs text-gray-400 mt-2">
                            Type "I got a job" or "Moved to London" to update naturally.
                        </p>
                    </>
                )}
            </div>
        </div>
    );
};

const DetailsScreen = ({ benefit, onBack, isSaved, onToggleSave }: any) => {
  const hasValidLink = isValidUrl(benefit.officialLink);

  return (
    <div className="flex flex-col h-full bg-background-light dark:bg-background-dark z-40 fixed inset-0">
      <header className="p-4 flex items-center justify-between bg-background-light/95 backdrop-blur z-20">
        <button onClick={onBack} className="size-10 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 flex items-center justify-center">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <div className="flex gap-2">
            <button onClick={() => onToggleSave(benefit)} className="size-10 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 flex items-center justify-center text-primary">
              <span className={`material-symbols-outlined ${isSaved ? 'icon-filled' : ''}`}>{isSaved ? 'bookmark' : 'bookmark_border'}</span>
            </button>
            <button onClick={() => shareContent(benefit.title, benefit.description, benefit.officialLink)} className="size-10 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined">share</span>
            </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-5 pb-24 no-scrollbar">
        <div className="mb-6">
             <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-3 ${getProviderColor(benefit.providerType)}`}>
                <span className="material-symbols-outlined text-sm">verified</span> {benefit.providerType}
             </div>
             <h1 className="text-2xl font-extrabold mb-2 leading-tight">{benefit.title}</h1>
             <p className="text-text-sub-light text-sm font-medium">By {benefit.sourceOrganization}</p>
        </div>

        <section className="mb-6 bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-900/20 dark:to-card-dark p-5 rounded-2xl border border-indigo-100 dark:border-indigo-900/50">
           <h3 className="font-bold text-md mb-2 flex items-center gap-2">
               <span className="material-symbols-outlined text-indigo-500">psychology</span> Why for you?
           </h3>
           <p className="text-sm leading-relaxed font-medium">{benefit.eligibilityReason}</p>
        </section>

        <section className="mb-6">
           <h3 className="font-bold text-lg mb-3">What you get</h3>
           <div className="bg-white dark:bg-card-dark p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 flex gap-4 items-start">
             <div className="bg-emerald-100 p-2 rounded-full text-emerald-600 shrink-0"><span className="material-symbols-outlined">redeem</span></div>
             <div>
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mb-1">Free / Subsidized</p>
                <p className="text-base leading-relaxed">{benefit.description}</p>
             </div>
           </div>
        </section>

        <section className="mb-6">
           <h3 className="font-bold text-lg mb-3">Check Eligibility</h3>
           <div className="space-y-3">
             {benefit.requirements.map((req: string, i: number) => (
               <div key={i} className="flex gap-3 p-3 bg-white dark:bg-card-dark rounded-xl border border-gray-100 dark:border-gray-800 items-start">
                 <span className="material-symbols-outlined text-gray-400 text-lg mt-0.5">check_circle</span>
                 <p className="text-sm font-medium leading-snug">{req}</p>
               </div>
             ))}
           </div>
        </section>

        <section className="mb-6">
          <h3 className="font-bold text-lg mb-4">How to claim</h3>
          <div className="pl-4 border-l-2 border-primary/20 space-y-6">
            {benefit.applicationSteps.map((step: string, i: number) => (
              <div key={i} className="relative">
                <div className="absolute -left-[25px] top-0 size-8 rounded-full bg-white dark:bg-card-dark border-2 border-primary flex items-center justify-center text-xs font-bold text-primary shadow-sm">{i + 1}</div>
                <p className="text-sm font-medium leading-relaxed pt-1">{step}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <div className="p-4 bg-white dark:bg-card-dark border-t border-gray-200 dark:border-gray-800 sticky bottom-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        {hasValidLink ? (
          <a href={benefit.officialLink} target="_blank" rel="noopener noreferrer" className="w-full h-14 bg-primary hover:bg-primary-dark text-white font-bold text-lg rounded-xl shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95">
            Visit Website <span className="material-symbols-outlined">open_in_new</span>
          </a>
        ) : (
          <div className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-gray-700 rounded-xl p-3">
            <p className="text-xs text-gray-500 font-bold uppercase mb-1 flex items-center gap-1"><span className="material-symbols-outlined text-sm">link_off</span> Link Unavailable</p>
            <p className="text-sm font-medium">{benefit.alternateAccess || `Search "${benefit.title}" online.`}</p>
          </div>
        )}
      </div>
    </div>
  );
};

// --- Main App ---

const App: React.FC = () => {
  const [screen, setScreen] = useState<ScreenName>(ScreenName.SPLASH);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [selectedBenefit, setSelectedBenefit] = useState<Benefit | null>(null);
  const [clarificationReq, setClarificationReq] = useState<ClarificationRequest | null>(null);
  const [savedBenefits, setSavedBenefits] = useState<Benefit[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Initialization
  useEffect(() => {
    const savedProfile = localStorage.getItem('freehi_profile');
    const savedHistory = localStorage.getItem('freehi_history');
    const savedCollection = localStorage.getItem('freehi_saved_collection');
    
    if (savedProfile) setProfile(JSON.parse(savedProfile));
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    if (savedCollection) setSavedBenefits(JSON.parse(savedCollection));
    
    const timer = setTimeout(() => {
        setScreen(savedProfile ? ScreenName.INPUT : ScreenName.ONBOARDING);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  const handleInputSubmit = async (text: string) => {
    setScreen(ScreenName.PROCESSING);
    try {
      const analyzedProfile = await GeminiService.analyzeUserProfile(text, profile || undefined);
      setProfile(analyzedProfile);
      localStorage.setItem('freehi_profile', JSON.stringify(analyzedProfile));

      if (analyzedProfile.clarificationNeeded) {
        setClarificationReq(analyzedProfile.clarificationNeeded);
        setScreen(ScreenName.CLARIFICATION);
        return;
      }

      const foundBenefits = await GeminiService.findBenefits(analyzedProfile);
      setBenefits(foundBenefits);
      
      // Save History
      const newHistoryItem: HistoryItem = { id: Date.now().toString(), timestamp: Date.now(), query: text, benefits: foundBenefits };
      const updatedHistory = [...history, newHistoryItem];
      setHistory(updatedHistory);
      localStorage.setItem('freehi_history', JSON.stringify(updatedHistory));
      
      setScreen(ScreenName.RESULTS);
    } catch (err) {
      console.error(err);
      setScreen(ScreenName.INPUT);
      alert("Error processing request.");
    }
  };

  const handleManualProfileUpdate = (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    localStorage.setItem('freehi_profile', JSON.stringify(updatedProfile));
    // Optionally alert or just let the user see the change
  };

  const handleClarificationAnswer = async (value: string) => {
    if (!profile || !clarificationReq) return;
    setScreen(ScreenName.PROCESSING);
    const updatedProfile = { ...profile, [clarificationReq.fieldToUpdate]: value, missingInfo: undefined };
    setProfile(updatedProfile);
    localStorage.setItem('freehi_profile', JSON.stringify(updatedProfile));
    try {
        const foundBenefits = await GeminiService.findBenefits(updatedProfile);
        setBenefits(foundBenefits);
        // Also save history for clarification flow
        const newHistoryItem: HistoryItem = { id: Date.now().toString(), timestamp: Date.now(), query: "Clarification Update", benefits: foundBenefits };
        const updatedHistory = [...history, newHistoryItem];
        setHistory(updatedHistory);
        localStorage.setItem('freehi_history', JSON.stringify(updatedHistory));
        setScreen(ScreenName.RESULTS);
    } catch(e) { setScreen(ScreenName.INPUT); }
  };

  const handleToggleSave = (benefit: Benefit) => {
    setSavedBenefits(prev => {
        const exists = prev.find(b => b.id === benefit.id);
        const newSaved = exists ? prev.filter(b => b.id !== benefit.id) : [benefit, ...prev];
        localStorage.setItem('freehi_saved_collection', JSON.stringify(newSaved));
        return newSaved;
    });
  };

  const handleLoadHistoryItem = (item: HistoryItem) => {
      setBenefits(item.benefits);
      setScreen(ScreenName.RESULTS);
  };

  // Render logic
  return (
    <div className="max-w-md mx-auto h-full min-h-screen bg-background-light dark:bg-background-dark shadow-2xl overflow-hidden relative">
      {screen === ScreenName.SPLASH ? (
          <Splash />
      ) : screen === ScreenName.ONBOARDING ? (
          // Re-use existing onboarding component (omitted for brevity, assume simple version here if needed, or stick to Input)
           <div className="flex flex-col h-full p-6 justify-center">
               <h1 className="text-3xl font-bold mb-4">Welcome to FreeHi</h1>
               <p className="mb-8">Your personal assistant for finding free benefits.</p>
               <button onClick={() => setScreen(ScreenName.INPUT)} className="bg-primary text-white p-4 rounded-xl font-bold">Start</button>
           </div>
      ) : screen === ScreenName.PROCESSING ? (
          <div className="flex flex-col items-center justify-center h-full">
               <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
               <p className="animate-pulse">Analyzing & Searching...</p>
          </div>
      ) : screen === ScreenName.CLARIFICATION && clarificationReq ? (
           // Simple Clarification View
           <div className="p-6 h-full flex flex-col justify-center">
               <h2 className="text-2xl font-bold mb-6">{clarificationReq.question}</h2>
               {clarificationReq.options.map(opt => (
                   <button key={opt.value} onClick={() => handleClarificationAnswer(opt.value)} className="w-full p-4 mb-3 rounded-xl bg-white dark:bg-card-dark border border-gray-200 shadow-sm text-left font-bold">{opt.label}</button>
               ))}
           </div>
      ) : screen === ScreenName.DETAILS && selectedBenefit ? (
          <DetailsScreen benefit={selectedBenefit} onBack={() => setScreen(ScreenName.RESULTS)} isSaved={savedBenefits.some(b => b.id === selectedBenefit.id)} onToggleSave={handleToggleSave} />
      ) : (
          // Main App with Bottom Nav
          <>
            {screen === ScreenName.INPUT && <InputScreen onSubmit={handleInputSubmit} profile={profile} />}
            {screen === ScreenName.RESULTS && (
                <div className="h-full flex flex-col">
                    <header className="px-6 pt-6 pb-2"><h1 className="text-2xl font-extrabold">Results</h1></header>
                    <div className="flex-1 overflow-y-auto px-4 no-scrollbar">
                        <BenefitListGrouped benefits={benefits} onSelect={(b: Benefit) => { setSelectedBenefit(b); setScreen(ScreenName.DETAILS); }} savedBenefits={savedBenefits} onToggleSave={handleToggleSave} />
                    </div>
                </div>
            )}
            {screen === ScreenName.SAVED && <SavedScreen savedBenefits={savedBenefits} onSelect={(b: Benefit) => { setSelectedBenefit(b); setScreen(ScreenName.DETAILS); }} onToggleSave={handleToggleSave} />}
            {screen === ScreenName.HISTORY && <HistoryScreen history={history} onLoadHistoryItem={handleLoadHistoryItem} />}
            {screen === ScreenName.PROFILE && <ProfileScreen profile={profile} onEdit={() => setScreen(ScreenName.INPUT)} onSave={handleManualProfileUpdate} />}
            
            <BottomNav screen={screen} setScreen={setScreen} />
          </>
      )}
    </div>
  );
};

export default App;