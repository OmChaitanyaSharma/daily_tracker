import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PenTool, Calendar, ArrowLeft, CheckCircle2, Clock, Sparkles, ArrowUpRight } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { getTodayStr } from '../utils/dateUtils';
import { isCurrentSlot, formatTime12h } from '../utils/scheduleDefaults';

const EMPTY_ARRAY: any[] = [];

export function HighlightsHub() {
  const todayStr = getTodayStr();
  const todayEntry = useLiveQuery(() => db.dayEntries.get(todayStr), [todayStr]);
  const allSlots = useLiveQuery(() => db.scheduleSlots.toArray()) ?? EMPTY_ARRAY;

  const currentDayOfWeek = useMemo(() => new Date().getDay(), []);

  const todaySlots = useMemo(() => {
    const daySpecific = allSlots.filter(s => s.dayOfWeek === currentDayOfWeek);
    const slots = daySpecific.length > 0
      ? daySpecific
      : allSlots.filter(s => s.dayOfWeek === -1 || s.dayOfWeek === undefined);
    return [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [allSlots, currentDayOfWeek]);

  const completedSlotsCount = useMemo(
    () => todaySlots.filter(s => s.completedDates?.includes(todayStr)).length,
    [todaySlots, todayStr]
  );

  const activeSlot = useMemo(
    () => todaySlots.find(s => isCurrentSlot(s.startTime, s.endTime)) || null,
    [todaySlots]
  );

  const hasLoggedHighlight = Boolean(todayEntry?.highlight && todayEntry.highlight.trim().length > 0);

  return (
    <div className="max-w-4xl mx-auto pb-24 animate-fade-in space-y-10 sm:space-y-14">
      <header className="flex items-center gap-4 sm:gap-6 border-b border-border-subtle pb-6">
        <Link
          to="/"
          className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-main transition-colors rounded-full hover:bg-bg-surface tap-press cursor-pointer"
          aria-label="Back to dashboard"
        >
          <ArrowLeft size={22} />
        </Link>
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-text-muted block mb-1">Section · Highlights</span>
          <h1 className="text-3xl sm:text-4xl font-serif italic text-text-main">Highlights &amp; Daily Routine</h1>
          <p className="text-xs sm:text-sm text-text-muted mt-1">Daily reflection journal and structured time-block schedule</p>
        </div>
      </header>

      {/* Two Editorial Hub Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* Tile 1: Highlight of the Day */}
        <Link to="/highlight/journal" className="block group">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press h-full flex flex-col justify-between gap-8">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 bg-accent-red-bg rounded-2xl text-accent-red flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <PenTool size={26} strokeWidth={1.6} />
              </div>
              <div className="flex items-center gap-2 text-text-muted">
                <span className="font-mono text-[11px] tracking-wider opacity-60">01</span>
                <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </div>

            <div>
              <h2 className="text-2xl sm:text-[1.75rem] font-serif text-text-main mb-2">Highlight of the Day</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                Reflect on your day, capture what made today worth remembering, and log your overall mood.
              </p>
            </div>

            <div className="w-full pt-4 border-t border-border-subtle/60 flex items-center justify-between text-xs">
              {hasLoggedHighlight ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-green-bg text-accent-green font-medium">
                  <CheckCircle2 size={13} />
                  <span>Today&apos;s Win Logged</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg-base border border-border-subtle text-text-muted">
                  <Sparkles size={13} className="text-accent-yellow" />
                  <span>Not logged yet today</span>
                </span>
              )}
              <span className="font-mono text-[10px] uppercase tracking-wider text-text-muted opacity-60">Journal</span>
            </div>
          </div>
        </Link>

        {/* Tile 2: Daily Planner & Schedule */}
        <Link to="/highlight/planner" className="block group">
          <div className="editorial-card rounded-3xl p-7 sm:p-9 hover-lift tap-press h-full flex flex-col justify-between gap-8">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 bg-accent-blue-bg rounded-2xl text-accent-blue flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                <Calendar size={26} strokeWidth={1.6} />
              </div>
              <div className="flex items-center gap-2 text-text-muted">
                <span className="font-mono text-[11px] tracking-wider opacity-60">02</span>
                <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>
            </div>

            <div>
              <h2 className="text-2xl sm:text-[1.75rem] font-serif text-text-main mb-2">Daily Planner &amp; Schedule</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                Time-blocked routine, focus blocks, and concrete deliverables across all 7 days or per day.
              </p>
            </div>

            <div className="w-full pt-4 border-t border-border-subtle/60 flex items-center justify-between gap-2 text-xs">
              {activeSlot ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue-bg text-accent-blue font-medium truncate">
                  <Clock size={13} className="shrink-0" />
                  <span className="truncate">{activeSlot.title} · {formatTime12h(activeSlot.startTime)}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg-base border border-border-subtle text-text-muted font-mono tabular-nums">
                  <span>{completedSlotsCount}/{todaySlots.length} Slots Done</span>
                </span>
              )}
              <span className="font-mono text-[10px] uppercase tracking-wider text-text-muted opacity-60 shrink-0">Key 2</span>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
