import { useState, useEffect } from 'react';
import TypingTest, { TYPING_LEVELS } from '../components/typing/TypingTest';
import { IconArrowLeft as ArrowLeft, IconLock as Lock, IconTrophy as Trophy } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo.jpg';
import SEOHead from '../components/common/SEOHead';
import { hasConsentFor } from '../utils/consent';

const EXPIRY_MS = 3 * 60 * 1000; // 3 minutes

export default function TypingPractice() {
  const [unlockedLevels, setUnlockedLevels] = useState<number[]>(() => {
    if (!hasConsentFor('functional')) return [10];
    const saved = localStorage.getItem('icst_typing_unlocked');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.levels && parsed.timestamp) {
           const now = new Date().getTime();
           if (now - parsed.timestamp < EXPIRY_MS) {
              return parsed.levels;
           }
        }
      } catch {
        return [10];
      }
    }
    return [10];
  });
  
  const [currentLevel, setCurrentLevel] = useState<number>(10);

  // Save to localStorage with timestamp only when Functional data consent is enabled
  useEffect(() => {
    if (!hasConsentFor('functional')) return;
    const data = {
       levels: unlockedLevels,
       timestamp: new Date().getTime()
    };
    localStorage.setItem('icst_typing_unlocked', JSON.stringify(data));
  }, [unlockedLevels]);

  const handleTestComplete = (passed: boolean) => {
    if (passed) {
       // Find the next level index
       const currentIndex = TYPING_LEVELS.indexOf(currentLevel);
       if (currentIndex < TYPING_LEVELS.length - 1) {
          const nextLevel = TYPING_LEVELS[currentIndex + 1];
          if (!unlockedLevels.includes(nextLevel)) {
             setUnlockedLevels(prev => [...prev, nextLevel]);
          }
       }
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col p-6 md:p-8 w-full">
      <SEOHead
        title="Typing Speed Test & Accuracy Tutor Online | ICST Chowberia"
        description="Practice touch typing with timed tests (10s to 120s), track words per minute (WPM), accuracy, and unlock higher skill tiers at ICST Chowberia."
        canonicalPath="/typing-practice"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Typing Practice', path: '/typing-practice' }
        ]}
        schema={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'ICST Interactive Typing Tutor',
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'All'
        }}
      />

      {/* Branding Header */}
      <header className="flex w-full justify-between items-center mb-8 max-w-7xl mx-auto">
        <Link to="/" className="flex items-center gap-3 no-underline group">
           <img
             src={logo}
             alt="ICST Chowberia Official Institute Logo"
             width={40}
             height={40}
             className="w-10 h-10 rounded-xl object-cover shadow-xs border border-slate-200/80"
           />
           <div className="flex flex-col">
              <span className="font-semibold text-lg leading-none tracking-tight text-[#0F172A]">ICST</span>
              <span className="text-[11px] font-medium text-[#64748B]">Chowberia</span>
           </div>
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/" className="flex items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#2572AB] transition-colors no-underline">
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </header>

      {/* Breadcrumbs */}
      <div className="max-w-5xl mx-auto w-full mb-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#2572AB] no-underline transition-colors">Home</Link>
          <span>/</span>
          <span className="text-[#0F172A] font-medium">Typing Practice</span>
        </nav>
      </div>

      <main className="flex-1 w-full flex flex-col items-center justify-start mt-2 max-w-5xl mx-auto">
        {/* Single Semantic H1 Tag */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-semibold text-[#0F172A] tracking-[-0.025em] mb-2">
            Interactive Typing Speed Test &amp; Practice
          </h1>
          <p className="text-[#475569] text-sm md:text-base max-w-md mx-auto">
            Test your keystroke accuracy, track real-time WPM, and unlock progressive speed challenge tiers.
          </p>
        </div>

        {/* Level Selector */}
        <div className="flex flex-col items-center w-full max-w-2xl mb-12">
           <div className="flex items-center gap-2 mb-4">
              <Trophy size={18} className="text-[#2572AB]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#0F172A]">Select Duration Challenge</h2>
           </div>
           
           <div className="flex flex-wrap justify-center gap-2 p-1.5 bg-[#FFFFFF] rounded-full shadow-[0_12px_28px_-16px_rgba(15,23,42,0.10)] border border-slate-200/90">
             {TYPING_LEVELS.map((level) => {
                const isUnlocked = unlockedLevels.includes(level);
                const isActive = currentLevel === level;
                
                return (
                  <button
                     key={level}
                     onClick={() => {
                        if (isUnlocked) setCurrentLevel(level);
                     }}
                     disabled={!isUnlocked}
                     className={`
                        relative flex items-center justify-center min-w-[78px] h-10 px-4 rounded-full text-sm font-medium tabular-nums transition-[color,background-color,border-color] duration-150 cursor-pointer
                        ${isActive 
                           ? 'bg-[#0F172A] text-white shadow-xs' 
                           : isUnlocked 
                              ? 'bg-transparent text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2572AB]' 
                              : 'bg-[#F8FAFC] text-slate-400 cursor-not-allowed border border-slate-200/80'
                        }
                     `}
                  >
                     {isUnlocked ? (
                        `${level}s`
                     ) : (
                        <div className="flex items-center gap-1.5 opacity-75">
                           <Lock size={14} aria-hidden="true" />
                           {level}s
                        </div>
                     )}
                  </button>
                )
             })}
           </div>
        </div>

        {/* Typing Engine */}
        {/* We key it by currentLevel so changing levels completely resets the engine state */}
        <TypingTest 
           key={currentLevel} 
           duration={currentLevel} 
           onComplete={handleTestComplete} 
        />
      </main>
      
      <footer className="mt-16 pb-8 text-center text-sm text-[#64748B] font-medium">
         <p>Focus on typing. Time will start automatically upon your first keystroke.</p>
      </footer>
    </div>
  );
}
