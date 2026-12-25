import { Link } from 'react-router-dom';
import { getSettings } from '../utils/settings';
import { Target, Heart, ArrowLeft, ArrowUpRight } from 'lucide-react';

export function Goals() {
  return (
    <div className="max-w-4xl mx-auto pb-24 animate-fade-in space-y-10 sm:space-y-14">
      <header className="flex items-center gap-4 sm:gap-6 border-b border-border-subtle pb-6">
        <Link
          to="/"
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-text-muted hover:text-text-main hover:bg-bg-surface transition-all tap-press"
          aria-label="Back to dashboard"
        >
          <ArrowLeft size={22} />
        </Link>
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-text-muted block mb-1">Section · Goals</span>
          <h1 className="text-3xl sm:text-4xl font-serif italic text-text-main">Goals</h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1">Milestones, physical measurements, and target dates</p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        <Link to="/goals/end-of-year" className="block group">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press h-full flex flex-col justify-between gap-8">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 bg-accent-yellow-bg rounded-2xl text-accent-yellow flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <Target size={26} strokeWidth={1.6} />
              </div>
              <div className="flex items-center gap-2 text-text-muted">
                <span className="font-mono text-[11px] tracking-wider opacity-60">01</span>
                <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl sm:text-[1.75rem] font-serif text-text-main mb-2">End of {getSettings().seasonName}</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                Core milestones and qualitative targets for the season.
              </p>
            </div>
          </div>
        </Link>

        <Link to="/goals/health" className="block group">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press h-full flex flex-col justify-between gap-8">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 bg-accent-red-bg rounded-2xl text-accent-red flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <Heart size={26} strokeWidth={1.6} />
              </div>
              <div className="flex items-center gap-2 text-text-muted">
                <span className="font-mono text-[11px] tracking-wider opacity-60">02</span>
                <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl sm:text-[1.75rem] font-serif text-text-main mb-2">Health &amp; Fitness</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                Weight tracking, body measurements, and athletic benchmarks.
              </p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
