import { Link } from 'react-router-dom';
import { CheckSquare, HeartPulse, GraduationCap, ArrowLeft, ArrowUpRight } from 'lucide-react';

export function Habits() {
  return (
    <div className="max-w-4xl mx-auto pb-24 animate-fade-in space-y-10 sm:space-y-14">
      <header className="flex items-center gap-4 sm:gap-6 border-b border-border-subtle pb-6">
        <Link to="/" className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-main transition-colors rounded-full hover:bg-bg-surface tap-press cursor-pointer" aria-label="Go back to home">
          <ArrowLeft size={22} />
        </Link>
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-text-muted block mb-1">Section · Habits</span>
          <h1 className="text-3xl sm:text-4xl font-serif italic text-text-main">Habits &amp; Tracking</h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1">Daily routines, workout sets, deep work hours, and coding questions</p>
        </div>
      </header>

      {/* Editorial 3-Tile Hub Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* Tile 1: Daily Habits */}
        <Link to="/habits/productivity" className="block group">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press h-full flex flex-col justify-between gap-8">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 bg-accent-blue-bg rounded-2xl text-accent-blue flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <CheckSquare size={26} strokeWidth={1.6} />
              </div>
              <div className="flex items-center gap-2 text-text-muted">
                <span className="font-mono text-[11px] tracking-wider opacity-60">01</span>
                <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl sm:text-[1.7rem] font-serif text-text-main mb-2">Daily Habits</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                Monthly completion matrix and consistency streak tracking.
              </p>
            </div>
          </div>
        </Link>

        {/* Tile 2: Exercise Tracking */}
        <Link to="/habits/health" className="block group">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press h-full flex flex-col justify-between gap-8">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 bg-accent-green-bg rounded-2xl text-accent-green flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <HeartPulse size={26} strokeWidth={1.6} />
              </div>
              <div className="flex items-center gap-2 text-text-muted">
                <span className="font-mono text-[11px] tracking-wider opacity-60">02</span>
                <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl sm:text-[1.7rem] font-serif text-text-main mb-2">Exercise &amp; Workout Sequence</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                10-drill &ldquo;Train Like You&apos;re 16&rdquo; routine, sets &times; reps tracker, and Tue/Thu rest days.
              </p>
            </div>
          </div>
        </Link>

        {/* Tile 3: Study, Deep Work & Coding Questions (Full-width feature anchor) */}
        <Link to="/habits/study" className="block group md:col-span-2">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5 sm:gap-6">
              <div className="w-14 h-14 bg-accent-yellow-bg rounded-2xl text-accent-yellow flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <GraduationCap size={26} strokeWidth={1.6} />
              </div>
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <h2 className="text-2xl sm:text-[1.75rem] font-serif text-text-main">Study, Deep Work &amp; Coding</h2>
                  <span className="px-2 py-0.5 rounded-full bg-accent-yellow-bg text-accent-yellow font-mono text-[10px] font-semibold uppercase tracking-wider">
                    + Questions Log
                  </span>
                </div>
                <p className="text-text-muted text-xs sm:text-sm leading-relaxed max-w-xl">
                  Focus hour graphs, subject categories, and daily coding questions solved across LeetCode, CodeChef, A2OJ Striver, and Others.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-text-muted self-end sm:self-center shrink-0">
              <span className="font-mono text-[11px] tracking-wider opacity-60">03</span>
              <ArrowUpRight size={18} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
