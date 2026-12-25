import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { CheckSquare, HeartPulse, GraduationCap, Code2, ArrowLeft, ArrowUpRight } from 'lucide-react';
import { db } from '../db';
import { getTodayStr } from '../utils/dateUtils';

export function Habits() {
  const todayStr = getTodayStr();
  const monthStartStr = format(startOfMonth(new Date()), 'yyyy-MM-dd');
  const monthEndStr = format(endOfMonth(new Date()), 'yyyy-MM-dd');

  const monthCodingLogs = useLiveQuery(
    () => db.codingLogs.where('date').between(monthStartStr, monthEndStr, true, true).toArray(),
    [monthStartStr, monthEndStr]
  ) || [];

  const todayQuestions = useMemo(
    () => monthCodingLogs.filter(l => l.date === todayStr).reduce((sum, l) => sum + (l.count || 0), 0),
    [monthCodingLogs, todayStr]
  );

  const monthQuestions = useMemo(
    () => monthCodingLogs.reduce((sum, l) => sum + (l.count || 0), 0),
    [monthCodingLogs]
  );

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

      {/* Editorial Hub Layout */}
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

        {/* Tile 3: Study, Deep Work & Coding (Full-width) */}
        <Link to="/habits/study" className="block group md:col-span-2">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5 sm:gap-6">
              <div className="w-14 h-14 bg-accent-blue-bg rounded-2xl text-accent-blue flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <GraduationCap size={26} strokeWidth={1.6} />
              </div>
              <div>
                <h2 className="text-2xl sm:text-[1.75rem] font-serif text-text-main mb-1">Study &amp; Deep Work</h2>
                <p className="text-text-muted text-xs sm:text-sm leading-relaxed max-w-xl">
                  Track deep work hours, manage subject categories, and chart monthly focus trends.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-text-muted self-end sm:self-center shrink-0">
              <span className="font-mono text-[11px] tracking-wider opacity-60">03</span>
              <ArrowUpRight size={18} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
          </div>
        </Link>

        {/* Tile 4: Coding Questions Log (New Full-width long card inside Habits — no separate top-level section) */}
        <Link to="/habits/coding" className="block group md:col-span-2">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5 sm:gap-6">
              <div className="w-14 h-14 bg-accent-yellow-bg rounded-2xl text-accent-yellow flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <Code2 size={26} strokeWidth={1.6} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-1">
                  <h2 className="text-2xl sm:text-[1.75rem] font-serif text-text-main">Coding Questions Log</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-accent-yellow-bg text-accent-yellow font-mono text-[10px] font-semibold uppercase tracking-wider tabular-nums">
                    {todayQuestions} Today · {monthQuestions} This Month
                  </span>
                </div>
                <p className="text-text-muted text-xs sm:text-sm leading-relaxed max-w-xl">
                  Log daily problems solved across LeetCode, CodeChef, A2OJ Striver, and Others with platform splits and history.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-text-muted self-end sm:self-center shrink-0">
              <span className="font-mono text-[11px] tracking-wider opacity-60">04</span>
              <ArrowUpRight size={18} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
