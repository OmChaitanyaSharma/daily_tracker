import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { format, startOfMonth, endOfMonth, addMonths, subMonths, parseISO, isBefore } from 'date-fns';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '../db';
import { getMinDateStr } from '../utils/dateUtils';
import { CodingQuestionsTracker } from '../components/CodingQuestionsTracker';

const EMPTY_ARRAY: any[] = [];

export function CodingQuestions() {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthStartStr = format(monthStart, 'yyyy-MM-dd');
  const monthEndStr = format(monthEnd, 'yyyy-MM-dd');
  const isCurrentMonth = format(currentDate, 'yyyy-MM') === format(new Date(), 'yyyy-MM');

  const codingLogs = useLiveQuery(
    () => db.codingLogs.where('date').between(monthStartStr, monthEndStr, true, true).toArray(),
    [monthStartStr, monthEndStr]
  ) ?? EMPTY_ARRAY;

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => {
    const prev = subMonths(currentDate, 1);
    const minDate = parseISO(getMinDateStr() + 'T00:00:00');
    if (!isBefore(endOfMonth(prev), minDate)) {
      setCurrentDate(prev);
    }
  };
  const goToToday = () => setCurrentDate(new Date());

  return (
    <div className="max-w-6xl mx-auto pb-24 animate-fade-in relative space-y-8">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-6">
        <div className="flex items-center gap-4">
          <Link
            to="/habits"
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-main transition-colors rounded-full hover:bg-bg-surface tap-press cursor-pointer"
            aria-label="Go back to habits"
          >
            <ArrowLeft size={22} />
          </Link>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-text-muted block mb-1">
              Habits · Problem Solving
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif italic text-text-main">
              Coding Questions
            </h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              LeetCode, CodeChef, A2OJ Striver, and custom judge entries
            </p>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center gap-1 sm:gap-2 self-start sm:self-auto bg-bg-surface border border-border-strong rounded-2xl p-1 shadow-sm">
          <button
            onClick={prevMonth}
            disabled={isBefore(endOfMonth(subMonths(currentDate, 1)), parseISO(getMinDateStr() + 'T00:00:00'))}
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-bg-base text-text-muted hover:text-text-main transition-colors cursor-pointer tap-press disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Previous month"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            onClick={goToToday}
            aria-label={isCurrentMonth ? `Current month: ${format(currentDate, 'MMMM yyyy')}` : 'Jump to current month'}
            className="min-h-[44px] px-3.5 py-1 text-sm font-medium text-text-main hover:bg-bg-base rounded-xl transition-colors cursor-pointer tap-press"
          >
            {format(currentDate, 'MMMM yyyy')}
          </button>

          <button
            onClick={nextMonth}
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-bg-base text-text-muted hover:text-text-main transition-colors cursor-pointer tap-press"
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </header>

      <CodingQuestionsTracker currentDate={currentDate} codingLogs={codingLogs} />
    </div>
  );
}
