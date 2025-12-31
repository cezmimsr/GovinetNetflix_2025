import { METRICS } from "./data";
import { AnimatedNumber } from './components/AnimatedNumber';
import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  LabelList
} from 'recharts';
import { DEFAULT_METRICS } from './constants';
import { SecurityMetrics, DataItem } from './types';
import { generateSecuritySummary } from './services/geminiService';
import { Slide } from './components/Slide';
import govinetLogo from "./assets/goninet_4.png";



const App: React.FC = () => {
 const [metrics, setMetrics] = useState<SecurityMetrics>(METRICS);

 const THEMES = {
  netflix: {
    accent: "#E50914", // Netflix Red
    accentSoft: "rgba(229, 9, 20, 0.35)",
    accentGlow: "rgba(229, 9, 20, 0.55)"
  }
};

const theme = THEMES.netflix;

  
  const [isEditing, setIsEditing] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const DEV_BYPASS_API = true;
  const totalSlides = 9;


  // Initialize and check for API key status on mount
  useEffect(() => {
    if (DEV_BYPASS_API) {
      setHasApiKey(true);
      return;
    }

    const checkApiKey = async () => {
      try {
        const has = await (window as any).aistudio.hasSelectedApiKey();
        setHasApiKey(has);
      } catch (e) {
        console.error("Error checking API key:", e);
        setHasApiKey(false);
      }
    };

    checkApiKey();
  }, []);

  const handleOpenSelectKey = async () => {
    await (window as any).aistudio.openSelectKey();
    setHasApiKey(true);
  };

  // Auto-Play Engine
useEffect(() => {
  let interval: number | undefined;
  let startTimeout: number | undefined;

  if (isAutoPlaying) {
    // 🔥 İlk geçiş 1 saniye sonra
    startTimeout = window.setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);

      // 🔁 Sonrakiler normal hızda (6s)
      interval = window.setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % totalSlides);
      }, 6000);
    }, 1000);
  }

  return () => {
    if (interval) clearInterval(interval);
    if (startTimeout) clearTimeout(startTimeout);
  };
}, [isAutoPlaying, totalSlides]);

  // 🔓 Enable scroll ONLY in Configure Data mode
  useEffect(() => {
    if (isEditing) {
      document.body.style.overflow = 'auto';
    } else {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = 'hidden';
    };
  }, [isEditing]);



  useEffect(() => {
    if (hasApiKey === true) {
      localStorage.setItem('securewrap_data_v2', JSON.stringify(metrics));
      const loadAiSummary = async () => {
        try {
          const summary = await generateSecuritySummary(metrics);
          setAiSummary(summary);
        } catch (error: any) {
          if (error?.message?.includes("Requested entity was not found")) {
            setHasApiKey(false);
          }
          console.error("Gemini Error:", error);
          setAiSummary("In 2025, your content was guarded like an unassailable digital fortress.");
        }
      };
      loadAiSummary();
    }
  }, [metrics, hasApiKey]);

  const formatNumber = (num: number) => new Intl.NumberFormat('en-US').format(num);
  const growth = metrics.prevYearVolume > 0 
    ? ((metrics.currentYearVolume - metrics.prevYearVolume) / metrics.prevYearVolume * 100).toFixed(0)
    : "0";

  const toggleAutoPlay = () => {
    setIsAutoPlaying(!isAutoPlaying);
    if (!isAutoPlaying) setCurrentSlide(0);
  };

  const goToSlide = (next: number) => {
    setIsAutoPlaying(false); // 🔥 kullanıcı dokundu → autoplay DURUR
    setCurrentSlide(next);
  };

  // 🔥 NAVIGATION ADD: next / prev helpers
  const goNext = useCallback(() => {
    const next = currentSlide === totalSlides - 1 ? 0 : currentSlide + 1;
    goToSlide(next);
  }, [currentSlide, totalSlides]);

  const goPrev = useCallback(() => {
    const prev = currentSlide === 0 ? totalSlides - 1 : currentSlide - 1;
    goToSlide(prev);
  }, [currentSlide, totalSlides]);

  // 🔥 NAVIGATION ADD: keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      switch (e.key) {
        case 'ArrowRight':
          e.preventDefault();
          goNext();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          goPrev();
          break;
        case 'Home':
          e.preventDefault();
          goToSlide(0);
          break;
        case 'End':
          e.preventDefault();
          goToSlide(totalSlides - 1);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, totalSlides]);

  const updateList = (listKey: 'top5Months' | 'top5Content', index: number, field: keyof DataItem, value: string | number) => {
    const newList = [...metrics[listKey]];
    newList[index] = { ...newList[index], [field]: value };
    setMetrics({ ...metrics, [listKey]: newList });
  };

  // --- AŞAĞISI DEĞİŞMEDİ ---
  // (render, slide’lar, click-area’lar, style block vs.)


  // Function to download the security "resume" report
  const downloadReport = () => {
    const reportContent = `
=========================================
SECUREWRAP ${metrics.year} - SECURITY RESUME
Customer: ${metrics.customerName}
=========================================

EXECUTIVE SUMMARY:
"${aiSummary || 'Security performance was optimal throughout the period.'}"

KEY PERFORMANCE INDICATORS:
- Total Threats Neutralized: ${formatNumber(metrics.threatsBlocked)}
- Year-over-Year Growth: +${growth}%
- Peak Activity Month: ${metrics.peakMonthName} (${formatNumber(metrics.peakMonthVolume)} actions)

ENFORCEMENT RANKING (TOP CONTENT):
${metrics.top5Content.map((c, i) => `${i + 1}. ${c.name}: ${formatNumber(c.value)}`).join('\n')}

MONTHLY ACTIVITY RANKING:
${metrics.top5Months.map((m, i) => `${i + 1}. ${m.name}: ${formatNumber(m.value)}`).join('\n')}

-----------------------------------------
Status: ${metrics.outtroSlogan}
Generated by SecureWrap Content Security
    `;
    const blob = new Blob([reportContent.trim()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${metrics.customerName}_Security_Wrapped_${metrics.year}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Mandatory API Key Selection UI overlay
  if (hasApiKey === false) {
    return (
      <div className="min-h-screen w-full bg-[#020617] flex items-center justify-center p-4 text-slate-100">
        <div className="glass p-8 sm:p-12 rounded-[2rem] sm:rounded-[3rem] max-w-lg w-full text-center space-y-6 sm:space-y-8 border border-white/10 shadow-2xl">
          <div className="h-16 w-16 sm:h-20 sm:w-20 bg-cyan-500/20 rounded-2xl sm:rounded-3xl flex items-center justify-center mx-auto border border-cyan-500/50">
            <svg className="w-8 h-8 sm:w-10 sm:h-10 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
          <div className="space-y-3 sm:space-y-4">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tighter uppercase">API Key Required</h2>
            <p className="text-slate-400 leading-relaxed font-light text-sm sm:text-base">
              To generate AI-powered security insights, you must select a valid API key from a paid Google Cloud project.
            </p>
          </div>
          <div className="pt-2 space-y-4">
            <button 
              onClick={handleOpenSelectKey}
              className="w-full py-4 sm:py-5 bg-cyan-500 text-slate-950 font-black rounded-xl sm:rounded-2xl shadow-xl shadow-cyan-500/20 hover:scale-[1.02] transition-all uppercase tracking-tighter text-sm sm:text-base"
            >
              Select API Key
            </button>
            <a 
              href="https://ai.google.dev/gemini-api/docs/billing" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block text-[10px] sm:text-xs font-bold text-cyan-500/60 uppercase tracking-widest hover:text-cyan-400 transition-colors"
            >
              Billing Documentation & Setup
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (hasApiKey === null) {
    return (
      <div className="min-h-screen w-full bg-[#020617] flex items-center justify-center">
        <div className="h-10 w-10 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="min-h-screen w-full bg-[#020617] p-4 sm:p-8 overflow-y-auto relative z-10">
        <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8 animate-fade-up">
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-white/10 pb-6 sticky top-0 bg-[#020617] z-50 gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
  <img
    src="/assets/goninet_4.png"
    alt="Govinet"
    className="h-6 sm:h-8 w-auto opacity-80"
  />

  <h1 className="text-2xl sm:text-3xl font-black gradient-text tracking-tighter">
    GOVINET DATA HUB
  </h1>
</div>

              <div className="flex items-center gap-3 pl-[2.25rem] sm:pl-[3rem]">
  <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-slate-500">
    Client
  </span>

  <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-cyan-400">
    {metrics.customerName}
  </span>

  <span className="text-slate-600">•</span>

  <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-slate-500">
    Year
  </span>

  <span className="text-[10px] sm:text-xs font-mono uppercase tracking-widest text-cyan-400">
    {metrics.year}
  </span>
</div>
</div>

            <div className="flex gap-2 sm:gap-4 w-full sm:w-auto">
              <button 
                onClick={downloadReport}
                title="Download Security Resume"
                className="flex items-center justify-center px-4 py-3 glass border border-white/10 text-cyan-400 rounded-xl hover:bg-white/5 transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </button>
              <button 
                onClick={() => setIsEditing(false)}
                className="flex-1 sm:flex-none px-4 sm:px-8 py-3 glass text-white font-bold rounded-xl sm:rounded-2xl hover:bg-white/5 transition-all text-sm"
              >
                BACK
              </button>
              <button 
                onClick={() => setIsEditing(false)}
                className="flex-1 sm:flex-none px-4 sm:px-8 py-3 bg-cyan-500 text-slate-950 font-black rounded-xl sm:rounded-2xl shadow-xl shadow-cyan-500/20 hover:scale-105 transition-transform text-sm"
              >
                PREVIEW
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 pb-10">
            <div className="glass p-6 sm:p-8 rounded-2xl sm:rounded-[2rem] space-y-6">
              <h2 className="text-sm sm:text-base font-bold text-cyan-400 border-b border-white/5 pb-2 uppercase tracking-widest">Partner Identity</h2>
              <div className="space-y-4">
                <label className="block">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Customer Name</span>
                  <input type="text" value={metrics.customerName} onChange={e => setMetrics({...metrics, customerName: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none text-cyan-50 text-sm" />
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <label>
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Target Year</span>
                    <input type="number" value={metrics.year} onChange={e => setMetrics({...metrics, year: parseInt(e.target.value)})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none text-cyan-50 font-mono text-sm" />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500 uppercase font-bold">Total Neutralized</span>
                    <input type="number" value={metrics.threatsBlocked} onChange={e => setMetrics({...metrics, threatsBlocked: parseInt(e.target.value)})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none text-cyan-50 font-mono text-sm" />
                  </label>
                </div>
              </div>
            </div>

            <div className="glass p-6 sm:p-8 rounded-2xl sm:rounded-[2rem] space-y-6">
               <h2 className="text-sm sm:text-base font-bold text-cyan-400 border-b border-white/5 pb-2 uppercase tracking-widest">Peak Events</h2>
               <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <label>
                      <span className="text-[10px] text-slate-500 uppercase">Peak Month</span>
                      <input type="text" value={metrics.peakMonthName} onChange={e => setMetrics({...metrics, peakMonthName: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none text-sm" />
                    </label>
                    <label>
                      <span className="text-[10px] text-slate-500 uppercase">Peak Volume</span>
                      <input type="number" value={metrics.peakMonthVolume} onChange={e => setMetrics({...metrics, peakMonthVolume: parseInt(e.target.value)})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none text-sm font-mono" />
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-[10px] text-slate-500 uppercase">Final Slogan</span>
                    <textarea rows={2} value={metrics.outtroSlogan} onChange={e => setMetrics({...metrics, outtroSlogan: e.target.value})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none resize-none text-sm" placeholder="Slogan..." />
                  </label>
               </div>
            </div>

            <div className="glass p-6 sm:p-8 rounded-2xl sm:rounded-[2rem] space-y-4">
              <h2 className="text-[10px] sm:text-xs font-bold text-cyan-400 uppercase tracking-[0.2em]">Enforcement Ranking (Content)</h2>
              <div className="space-y-2">
                {metrics.top5Content.map((item, i) => (
                  <div key={`content-${i}`} className="flex gap-2 items-center bg-white/5 p-2 rounded-lg border border-white/5">
                    <span className="text-[10px] text-slate-500 w-4 font-mono">{i + 1}</span>
                    <input type="text" value={item.name} placeholder="Title" onChange={e => updateList('top5Content', i, 'name', e.target.value)} className="flex-1 bg-transparent border-b border-white/10 p-1 outline-none focus:border-cyan-500 text-xs sm:text-sm" />
                    <input type="number" value={item.value} placeholder="Vol" onChange={e => updateList('top5Content', i, 'value', parseInt(e.target.value))} className="w-20 sm:w-24 bg-transparent border-b border-white/10 p-1 outline-none focus:border-cyan-500 text-xs sm:text-sm font-mono text-cyan-400 text-right" />
                  </div>
                ))}
              </div>
            </div>

            <div className="glass p-6 sm:p-8 rounded-2xl sm:rounded-[2rem] space-y-4 flex flex-col">
              <h2 className="text-[10px] sm:text-xs font-bold text-cyan-400 uppercase tracking-[0.2em]">Year-over-Year scaling</h2>
               <div className="grid grid-cols-2 gap-4 mt-2">
                  <label>
                    <span className="text-[10px] text-slate-500 uppercase">Last Year Vol</span>
                    <input type="number" value={metrics.prevYearVolume} onChange={e => setMetrics({...metrics, prevYearVolume: parseInt(e.target.value)})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none text-sm" />
                  </label>
                  <label>
                    <span className="text-[10px] text-slate-500 uppercase">Current Year Vol</span>
                    <input type="number" value={metrics.currentYearVolume} onChange={e => setMetrics({...metrics, currentYearVolume: parseInt(e.target.value)})} className="w-full bg-white/5 border border-white/10 rounded-lg p-3 mt-1 focus:border-cyan-500 outline-none text-sm" />
                  </label>
               </div>
               <h2 className="text-[10px] sm:text-xs font-bold text-cyan-400 uppercase tracking-[0.2em] mt-6">Monthly Volume Ranking</h2>
               <div className="space-y-2 mt-2">
                {metrics.top5Months.map((item, i) => (
                  <div key={`month-${i}`} className="flex gap-2 items-center bg-white/5 p-2 rounded-lg border border-white/5">
                    <span className="text-[10px] text-slate-500 w-4 font-mono">{i + 1}</span>
                    <input type="text" value={item.name} placeholder="Month" onChange={e => updateList('top5Months', i, 'name', e.target.value)} className="flex-1 bg-transparent border-b border-white/10 p-1 outline-none focus:border-cyan-500 text-xs sm:text-sm" />
                    <input type="number" value={item.value} placeholder="Vol" onChange={e => updateList('top5Months', i, 'value', parseInt(e.target.value))} className="w-20 sm:w-24 bg-transparent border-b border-white/10 p-1 outline-none focus:border-cyan-500 text-xs sm:text-sm font-mono text-cyan-400 text-right" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full overflow-hidden bg-[#020617] text-slate-100 flex flex-col">
      <div className="diagonal-line top-1/4 -left-1/4 opacity-30"></div>
      
      {/* Dynamic Slide Progress Bar */}
      <div className="absolute top-0 left-0 right-0 z-50 flex gap-1 p-1 sm:p-2">
        {Array.from({ length: totalSlides }).map((_, i) => (
          <div key={i} className="h-1 flex-1 rounded-full overflow-hidden bg-white/5">
            <div 
              className={`h-full bg-cyan-500 transition-all duration-[6000ms] ease-linear ${i === currentSlide && isAutoPlaying ? 'w-full' : i < currentSlide ? 'w-full' : 'w-0'}`}
              style={i === currentSlide && isAutoPlaying ? {} : { transition: 'none' }}
            />
          </div>
        ))}
      </div>

      <main className="flex-1 relative z-10 w-full h-full">
        <Slide isActive={currentSlide === 0}>
         <div className="text-left w-full max-w-2xl animate-fade-up animate-reveal animate-delay-1 px-4">
             <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
                <div className="h-8 w-8 sm:h-10 sm:w-10 bg-cyan-500/20 border border-cyan-500/50 rounded-lg flex items-center justify-center">
                  <div className="h-3 w-3 sm:h-4 sm:w-4 bg-cyan-500 rounded-full animate-pulse"></div>
                </div>
                <span className="text-[10px] sm:text-xs font-bold font-mono tracking-widest text-cyan-500 uppercase">Partner Protocol Active</span>
             </div>
            <h1 className="text-4xl sm:text-6xl md:text-8xl font-black mb-4 tracking-tighter leading-none">
              {metrics.customerName} <br />
              <span className="gradient-text">{metrics.year} Wrapped.</span>
            </h1>
            <p className="text-slate-500 text-lg sm:text-xl font-light mb-8 sm:mb-12 max-w-md border-l-2 border-cyan-500/30 pl-4 sm:pl-6">
              Insights and enforcement results for your intellectual property ecosystem.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto">
              <button 
  onClick={toggleAutoPlay}
  style={{ backgroundColor: theme.accent }}
  className="w-full sm:w-auto px-8 sm:px-10 py-4 sm:py-5
             text-white font-black rounded-xl sm:rounded-2xl
             shadow-xl hover:scale-105 transition-all
             uppercase tracking-tighter text-sm sm:text-base"
>

                {isAutoPlaying ? 'STOP ANIMATION' : 'PLAY WRAPPED'}
              </button>
              <button onClick={() => setIsEditing(true)} className="w-full sm:w-auto px-8 sm:px-10 py-4 sm:py-5 glass border border-white/10 text-white font-bold rounded-xl sm:rounded-2xl hover:bg-white/5 transition-all uppercase tracking-tighter text-sm sm:text-base">CONFIGURE DATA</button>
            </div>
          </div>
        </Slide>

        <Slide isActive={currentSlide === 1}>
          <div className="text-center space-y-4 sm:space-y-8 px-4">
            <div className="text-6xl sm:text-9xl md:text-[12rem] lg:text-[16rem] font-black tracking-tighter leading-none gradient-text drop-shadow-[0_0_50px_rgba(34,211,238,0.3)] animate-pulse break-words">
              <AnimatedNumber
  value={metrics.threatsBlocked}
  className="gradient-text"
  style={{
    textShadow: `0 0 80px ${theme.accentGlow}`
  }}
/>


            </div>
            <p className="text-xl sm:text-3xl text-slate-400 font-light tracking-widest uppercase">Total Threats Neutralized</p>
            <div className="h-1 w-16 sm:w-24 bg-cyan-500 mx-auto rounded-full"></div>
          </div>
        </Slide>

         <Slide isActive={currentSlide === 2}>
          <div className="text-center space-y-10 px-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.5em] text-cyan-500">
              Search Enforcement Impact
            </span>

            {/* GOOGLE DELIST */}
            <div className="space-y-6">
              <div className="text-6xl sm:text-9xl md:text-[12rem] font-black gradient-text tracking-tighter">
                <AnimatedNumber
                  key={`google-${currentSlide}`}
                  value={metrics.googleDelistedLinks}
                  formatter={(n) => n.toLocaleString()}
                  duration={1600}
                />
              </div>

              <p className="text-xl sm:text-3xl text-slate-400 font-light uppercase tracking-widest">
                Google Search Results Delisted
              </p>
            </div>

            <div className="h-px w-24 bg-cyan-500/40 mx-auto my-4" />

            {/* DMCA */}
            <div className="space-y-4 pt-4">
              <div className="text-4xl sm:text-6xl font-black text-cyan-400">
                <AnimatedNumber
                  key={`dmca-${currentSlide}`}
                  value={metrics.threatsBlocked}
                  formatter={(n) => n.toLocaleString()}
                  duration={1400}
                />
              </div>

              <p className="text-sm sm:text-lg uppercase tracking-[0.3em] text-slate-500">
                DMCA Takedown Actions
              </p>
            </div>
          </div>
        </Slide>


<Slide isActive={currentSlide === 3}>
  <div className="h-full flex flex-col justify-center items-center text-center px-4">

    {/* KICKER */}
    <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.5em] text-cyan-500 mb-4">
      Activity Velocity Peak
    </span>

    {/* MONTH */}
    <h1 className="text-6xl sm:text-8xl md:text-[9rem] font-black tracking-tighter text-white leading-none mb-6">
      {metrics.peakMonthName}
    </h1>

    {/* 🔥 NUMBER — ARTIK SAHNENİN YILDIZI */}
<AnimatedNumber
  key={`peak-volume-${currentSlide}`}
  value={metrics.peakMonthVolume}
  duration={1800}
  className="
    text-6xl sm:text-8xl md:text-[10rem]
    font-black tracking-tighter
    gradient-text
    drop-shadow-[0_0_80px_rgba(34,211,238,0.45)]
  "
/>

  

    {/* LABEL */}
    <p className="mt-4 text-xs sm:text-sm uppercase tracking-[0.4em] text-slate-400">
      Enforcement Actions
    </p>

    {/* DIVIDER */}
    <div className="mt-10 h-1 w-40 bg-gradient-to-r from-transparent via-cyan-500 to-transparent" />

  </div>
</Slide>


<Slide isActive={currentSlide === 4}>
  <div className="h-full w-full flex flex-col justify-center items-center px-4">

    {/* HEADER */}
    <div className="mb-12 text-center animate-fade-up">
      <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.6em] text-cyan-500">
        Monthly Enforcement Ranking
      </span>
    </div>

    {/* HERO GRAPH STAGE */}
    <div
      className="
        relative
        w-full max-w-7xl
        h-[75vh]
        glass rounded-[3.5rem]
        px-12 py-16
        border border-white/5
        shadow-[0_0_140px_rgba(34,211,238,0.12)]
      "
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={metrics.top5Months}
          margin={{ top: 80, right: 40, left: 40, bottom: 60 }}
        >
          <defs>
            <linearGradient id="heroBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={1} />
              <stop offset="100%" stopColor="#6366f1" stopOpacity={0.7} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(255,255,255,0.04)"
          />

          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{
              fill: '#e5e7eb',
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: '0.2em',
            }}
            dy={20}
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          />

          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.06)' }}
            contentStyle={{
              backgroundColor: '#020617',
              border: '1px solid rgba(34,211,238,0.4)',
              borderRadius: '20px',
              fontSize: '14px',
              padding: '14px',
            }}
            itemStyle={{ color: '#22d3ee', fontWeight: 900 }}
            formatter={(v: number) => [v.toLocaleString(), 'Actions']}
          />

          {/* 🔥 BAR */}
          <Bar
            dataKey="value"
            barSize={96}
            radius={[28, 28, 8, 8]}
            animationDuration={2000}
            animationBegin={400}
          >
            {metrics.top5Months.map((entry, i) => (
              <Cell
  key={`cell-${i}`}
  fill={
    entry.name === metrics.peakMonthName
      ? theme.accent
      : 'rgba(148,163,184,0.35)'
  }
/>

            ))}

            {/* 🔢 VALUE LABELS */}
            <LabelList
              dataKey="value"
              position="top"
              formatter={(v: number) => v.toLocaleString()}
              fill="#22d3ee"
              fontSize={16}
              fontWeight={900}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>

    {/* FOOTER */}
    <div className="mt-10 text-center animate-fade-up">
      <p className="text-xs sm:text-sm uppercase tracking-[0.5em] text-slate-500">
        Peak month highlighted
      </p>
    </div>
  </div>
</Slide>




        <Slide isActive={currentSlide === 5}>
          <div className="text-center space-y-8 sm:space-y-12 px-4">
             <div className="inline-block px-4 sm:px-6 py-2 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-400 text-[10px] sm:text-sm font-bold tracking-[0.2em] uppercase mb-4">Capacity Delta</div>
             <div className="flex justify-center items-end gap-6 sm:gap-16 mb-4 sm:mb-8">
                <div className="space-y-2 sm:space-y-4">
                   <div className="text-lg sm:text-2xl font-black font-mono text-slate-600">{formatNumber(metrics.prevYearVolume)}</div>
                   <div className="h-20 sm:h-32 w-12 sm:w-20 bg-white/5 rounded-xl sm:rounded-2xl border border-white/10"></div>
                   <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">{metrics.year - 1}</p>
                </div>
                <div className="space-y-2 sm:space-y-4">
                   <div className="text-2xl sm:text-4xl font-black font-mono text-cyan-500">{formatNumber(metrics.currentYearVolume)}</div>
                   <div className="h-48 sm:h-80 w-16 sm:w-24 bg-gradient-to-t from-cyan-500/40 to-cyan-400/20 rounded-xl sm:rounded-2xl border border-cyan-500/50 shadow-[0_0_40px_rgba(34,211,238,0.2)]"></div>
                   <p className="text-[10px] text-cyan-500 font-black uppercase tracking-widest">{metrics.year}</p>
                </div>
             </div>
            <div className="flex items-baseline justify-center gap-2 animate-pulse">
  <span className="text-7xl sm:text-9xl md:text-[12rem] font-black text-white">+</span>

  <AnimatedNumber
    value={Number(growth)}
    duration={1400}
    className="text-7xl sm:text-9xl md:text-[12rem] font-black text-white"
  />

  <span className="text-6xl sm:text-8xl md:text-[10rem] font-black text-white">%</span>
</div>

            <p className="text-slate-400 uppercase tracking-[0.5em] text-xs sm:text-lg font-light">Ecosystem Protection Scaling</p>
          </div>
        </Slide>


  <Slide isActive={currentSlide === 6}>
  <div className="w-full max-w-4xl px-4 flex flex-col items-center justify-center text-center">

    {/* HEADER */}
    <div className="space-y-3 mb-10 animate-fade-up">
      <span className="text-[10px] font-mono uppercase tracking-[0.5em] text-cyan-500">
        Highest Enforcement Priority
      </span>

     <h3 className="text-4xl sm:text-7xl md:text-9xl font-black tracking-tighter uppercase leading-tight text-white">
  {metrics.top5Content[0]?.name}
</h3>


      <p className="text-slate-500 text-sm sm:text-2xl font-light italic">
        Focus leader in {metrics.customerName}&apos;s asset protection strategy.
      </p>
    </div>

    {/* FARGO NUMBER */}
    <div className="mb-12">
      <div className="text-5xl sm:text-7xl md:text-[8rem] font-black gradient-text tracking-tighter drop-shadow-[0_0_40px_rgba(34,211,238,0.35)]">
        <AnimatedNumber
          key={`fargo-main-${currentSlide}`}
          value={metrics.top5Content[0]?.value || 0}
          duration={1800}
          className="gradient-text opacity-100"
        />
      </div>

      <p className="text-[10px] sm:text-xs uppercase tracking-[0.4em] text-slate-400 mt-2">
        Enforcement Actions
      </p>
    </div>

  </div>
</Slide>


         <Slide isActive={currentSlide === 7}>
  <div className="w-full max-w-4xl px-4 flex flex-col items-center justify-center text-center">

    {/* HEADER */}
    <div className="space-y-2 mb-10 animate-fade-up">
      <span className="text-[10px] font-mono uppercase tracking-[0.5em] text-cyan-500">
        Enforcement Ranking
      </span>
      
<h3 className="text-4xl sm:text-7xl md:text-9xl font-black tracking-tighter uppercase leading-tight text-white">
  {metrics.top5Content[0]?.name}
</h3>

    </div>

    {/* DIVIDER */}
    <div className="h-px w-40 bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent mb-10" />

    {/* LEADERBOARD */}
    <div className="w-full space-y-4">
      {metrics.top5Content.slice(1, 5).map((item, i) => (
        <div
          key={item.name}
          className="flex items-center justify-between px-6 py-4 rounded-2xl glass border border-white/5
                     opacity-0 translate-x-6 animate-reveal"
          style={{ animationDelay: `${(i + 1) * 120}ms` }}
        >
          <div className="flex items-center gap-4">
            <span className="text-sm sm:text-lg font-black font-mono text-slate-600">
              0{i + 2}
            </span>

            <span className="font-bold text-slate-200 text-sm sm:text-lg">
              {item.name}
            </span>
          </div>

          <span className="font-mono text-cyan-400 font-black text-sm sm:text-xl">
            <AnimatedNumber
              key={`fargo-rank-${i}-${currentSlide}`}
              value={item.value}
              duration={1000}
            />
          </span>
        </div>
      ))}
    </div>

  </div>
</Slide>


 <Slide isActive={currentSlide === 8}>
  <div
    className="relative w-full h-full overflow-hidden px-4 py-8 sm:py-12
               bg-gradient-to-br from-[#020617] via-[#020617] to-[#04152d]
               animate-gradient-shift"
  >

    {/* 🎊 CONFETTI / LIGHT PARTICLES */}
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 30 }).map((_, i) => (
        <span
          key={i}
          className="absolute block h-1 w-1 rounded-full bg-cyan-400/40
                     animate-confetti"
          style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 4}s`,
            animationDuration: `${6 + Math.random() * 6}s`,
          }}
        />
      ))}
    </div>

    <div className="relative z-10 grid grid-rows-[1fr_auto_auto] h-full">

      {/* ===== HERO SLOGAN ===== */}
      <div className="flex flex-col items-center justify-center text-center">
        <h2 className="text-4xl sm:text-6xl md:text-8xl lg:text-[9rem]
                       font-black tracking-tighter leading-none uppercase">
          {metrics.outtroSlogan.split(',').map((part, i) => (
            <span
              key={i}
              className={
                i === metrics.outtroSlogan.split(',').length - 1
                  ? 'gradient-text block'
                  : 'block text-slate-400 opacity-20'
              }
            >
              {part.trim()}
            </span>
          ))}
        </h2>
      </div>

      {/* ===== HAPPY NEW YEAR ===== */}
      <div className="flex justify-center items-center py-6 sm:py-8 animate-fade-up">
        <span className="text-lg sm:text-2xl md:text-3xl
                         font-light tracking-[0.4em]
                         text-cyan-400 uppercase">
          Happy New Year ✨
        </span>
      </div>

      {/* ===== FOOTER ===== */}
      <div className="flex flex-col items-center gap-6 sm:gap-8 pb-4">

        {/* GOVINET LOGO — SLOW PULSE GLOW */}
        <div className="flex flex-col items-center gap-2">
          <span className="text-[10px] uppercase tracking-[0.4em] text-slate-500">
            Powered by
          </span>

          <img
            src={govinetLogo}
            alt="Govinet"
            className="h-14 sm:h-18 md:h-22
                       opacity-85
                       animate-logo-pulse
                       drop-shadow-[0_0_40px_rgba(34,211,238,0.45)]"
            draggable={false}
          />
        </div>

        {/* CTA + SHARE */}
        <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-6 w-full max-w-md sm:max-w-none">

          <button
            onClick={() => setCurrentSlide(0)}
            className="w-full sm:w-auto px-10 py-4 sm:px-14 sm:py-6
                       glass border border-white/10
                       rounded-xl sm:rounded-3xl
                       font-black uppercase tracking-widest
                       hover:bg-white/5 transition-all
                       text-xs sm:text-sm"
          >
            REWATCH LOOP
          </button>

          <button
            onClick={downloadReport}
            className="w-full sm:w-auto px-10 py-4 sm:px-14 sm:py-6
                       bg-cyan-500 text-slate-950
                       rounded-xl sm:rounded-3xl
                       font-black uppercase tracking-widest
                       hover:scale-105 transition-all
                       shadow-2xl shadow-cyan-500/20
                       text-xs sm:text-sm"
          >
            DOWNLOAD RESUME
          </button>

          {/* 🔗 SHARE BUTTON */}
          <button
            onClick={async () => {
              const shareData = {
                title: "SecureWrap 2025",
                text: "Protected. Scaled. Unstoppable.",
                url: window.location.href,
              };

              if (navigator.share) {
                await navigator.share(shareData);
              } else {
                navigator.clipboard.writeText(window.location.href);
                alert("Link copied to clipboard!");
              }
            }}
            className="w-full sm:w-auto px-10 py-4 sm:px-14 sm:py-6
                       bg-white text-slate-950
                       rounded-xl sm:rounded-3xl
                       font-black uppercase tracking-widest
                       hover:scale-105 transition-all
                       shadow-2xl shadow-white/10
                       text-xs sm:text-sm"
          >
            SHARE
          </button>
        </div>
      </div>
    </div>

    {/* 🎨 ANIMATIONS */}
    <style>{`
      @keyframes gradient-shift {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      .animate-gradient-shift {
        background-size: 200% 200%;
        animation: gradient-shift 20s ease infinite;
      }

      @keyframes confetti {
        0% { transform: translateY(-10%) scale(1); opacity: 0; }
        10% { opacity: 1; }
        100% { transform: translateY(120vh) scale(0.8); opacity: 0; }
      }
      .animate-confetti {
        animation-name: confetti;
        animation-timing-function: linear;
        animation-iteration-count: infinite;
      }

      @keyframes logo-pulse {
        0%, 100% { transform: scale(1); opacity: 0.85; }
        50% { transform: scale(1.05); opacity: 1; }
      }
      .animate-logo-pulse {
        animation: logo-pulse 4s ease-in-out infinite;
      }
    `}</style>
  </div>
</Slide>


      </main>

      {/* Navigation areas (visible feedback on tap/hover) */}
      <div className="absolute inset-0 pointer-events-none flex z-40">
        <div 
          className="w-1/4 h-full pointer-events-auto cursor-w-resize group select-none" 
         onClick={() => goToSlide(Math.max(0, currentSlide - 1))}
 aria-label="Previous Slide"
        >
           <div className="h-full w-12 sm:w-24 opacity-0 group-active:opacity-20 sm:group-hover:opacity-10 bg-gradient-to-r from-cyan-500/30 to-transparent transition-opacity"></div>
        </div>
        <div className="flex-1"></div>
        <div 
          className="w-1/4 h-full pointer-events-auto cursor-e-resize group flex justify-end select-none" 
          onClick={() => {
  const next =
    currentSlide === totalSlides - 1 ? 0 : currentSlide + 1;
  goToSlide(next);
}}

          aria-label="Next Slide"
        >
           <div className="h-full w-12 sm:w-24 opacity-0 group-active:opacity-20 sm:group-hover:opacity-10 bg-gradient-to-l from-cyan-500/30 to-transparent transition-opacity"></div>
        </div>
      </div>

      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 10s linear infinite;
        }
      `}</style>

      <style>{`
  /* ===== GLOBAL RESPONSIVE GUARD ===== */

  html, body {
    height: 100%;
    overflow: hidden;
  }

  /* Prevent giant text overflow */
  .responsive-hero {
    font-size: clamp(2.5rem, 8vw, 9rem);
    line-height: 0.95;
  }

  .responsive-subhero {
    font-size: clamp(1rem, 3vw, 2.5rem);
  }

  /* CTA always visible on mobile */
  @media (max-height: 700px) {
    .cta-safe {
      padding-bottom: env(safe-area-inset-bottom);
    }
  }

  /* Prevent slide overflow */
  .slide-safe {
    max-height: 100vh;
    overflow: hidden;
  }
`}</style>

    </div>
  );
};

export default App;
