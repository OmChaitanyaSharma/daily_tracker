import { useState, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Code2, Plus, Trash2, CheckCircle2, Layers } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import clsx from 'clsx';
import { db, type CodingLog, type CodingPlatform } from '../db';
import { CODING_PLATFORMS, getCodingPlatformMeta } from '../utils/codingPlatforms';
import { getTodayStr } from '../utils/dateUtils';
import { useSound } from '../hooks/useSound';
import { auth } from '../firebase';
import { deleteDocumentFromCloud } from '../services/cloudSync';

interface CodingQuestionsTrackerProps {
  currentDate: Date;
  codingLogs: CodingLog[];
}

const BreakdownTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  return (
    <div className="glass-panel rounded-xl px-3.5 py-2.5 text-xs shadow-xl">
      <div className="flex items-center gap-2 font-medium text-text-main">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
        <span>{item.label}</span>
      </div>
      <div className="font-mono tabular-nums text-text-main font-semibold mt-1">
        {item.count} {item.count === 1 ? 'question' : 'questions'}
      </div>
    </div>
  );
};

export function CodingQuestionsTracker({ currentDate, codingLogs }: CodingQuestionsTrackerProps) {
  const { playSuccess, playThump, playClick } = useSound();

  const [entryDate, setEntryDate] = useState(getTodayStr());
  const [platform, setPlatform] = useState<CodingPlatform>('leetcode');
  const [customPlatform, setCustomPlatform] = useState('');
  const [count, setCount] = useState('1');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);

  const monthTotal = useMemo(() => codingLogs.reduce((sum, l) => sum + (l.count || 0), 0), [codingLogs]);
  const todayStr = getTodayStr();
  const todayTotal = useMemo(
    () => codingLogs.filter(l => l.date === todayStr).reduce((sum, l) => sum + (l.count || 0), 0),
    [codingLogs, todayStr]
  );

  const platformTotals = useMemo(() => {
    const map: Record<CodingPlatform, number> = {
      leetcode: 0,
      codechef: 0,
      a2oj_striver: 0,
      others: 0
    };
    codingLogs.forEach(log => {
      if (log.platform in map) {
        map[log.platform] += log.count || 0;
      } else {
        map.others += log.count || 0;
      }
    });
    return CODING_PLATFORMS.map(p => ({
      ...p,
      count: map[p.id],
      share: monthTotal > 0 ? Math.round((map[p.id] / monthTotal) * 100) : 0
    }));
  }, [codingLogs, monthTotal]);

  const activePlatformMeta = getCodingPlatformMeta(platform);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCount = parseInt(count, 10);
    if (isNaN(parsedCount) || parsedCount < 1) {
      setErrorMsg('Enter at least 1 question.');
      return;
    }
    if (parsedCount > 200) {
      setErrorMsg('Maximum 200 questions per single entry.');
      return;
    }
    if (!entryDate) {
      setErrorMsg('Pick a valid date.');
      return;
    }

    setErrorMsg('');

    const record: CodingLog = {
      id: crypto.randomUUID(),
      date: entryDate,
      platform,
      count: parsedCount,
      createdAt: new Date().toISOString()
    };

    if (platform === 'others' && customPlatform.trim()) {
      record.customPlatform = customPlatform.trim();
    }
    if (notes.trim()) {
      record.notes = notes.trim();
    }

    await db.codingLogs.add(record);
    setCount('1');
    setNotes('');
    if (platform === 'others') setCustomPlatform('');
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2200);
    playSuccess();
  };

  const handleUpdateCount = async (logId: string, value: number) => {
    if (isNaN(value) || value < 1 || value > 200) return;
    await db.codingLogs.update(logId, { count: value });
    playClick();
  };

  const handleUpdatePlatform = async (logId: string, newPlatform: CodingPlatform) => {
    await db.codingLogs.update(logId, { platform: newPlatform });
    playClick();
  };

  const handleDeleteLog = async (logId: string) => {
    await db.codingLogs.delete(logId);
    if (auth.currentUser) {
      deleteDocumentFromCloud(auth.currentUser.uid, 'codingLogs', logId).catch(() => {});
    }
    playThump();
  };

  const sortedLogs = useMemo(
    () => [...codingLogs].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || '')),
    [codingLogs]
  );

  return (
    <section
      id="coding-questions"
      className="editorial-card rounded-2xl sm:rounded-[2rem] overflow-hidden p-5 sm:p-10 space-y-8 sm:space-y-10"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-text-muted">
            <Code2 size={13} className="text-accent-yellow" />
            <span>Problem Solving Log</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif text-text-main leading-tight">
            Coding Questions Solved
          </h2>
          <p className="text-xs sm:text-sm text-text-muted">
            Track daily problem volume across LeetCode, CodeChef, A2OJ Striver, and other judges for {format(currentDate, 'MMMM yyyy')}.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="px-3.5 py-2 rounded-2xl bg-bg-base border border-border-subtle text-right">
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">Today</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-text-main leading-tight">
              {todayTotal} <span className="text-[11px] font-normal text-text-muted">Q</span>
            </div>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-bg-base border border-border-subtle text-right">
            <div className="text-[10px] font-mono uppercase tracking-wider text-text-muted">This Month</div>
            <div className="text-lg font-mono font-semibold tabular-nums text-accent-yellow leading-tight">
              {monthTotal} <span className="text-[11px] font-normal text-text-muted">Q</span>
            </div>
          </div>
        </div>
      </div>

      {/* Entry Form + Platform Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Left: Log Entry Form */}
        <form onSubmit={handleAddEntry} className="lg:col-span-7 space-y-5 bg-bg-base/60 border border-border-subtle rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-[0.18em] text-text-muted">New Entry</span>
            {savedFeedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-green animate-fade-in">
                <CheckCircle2 size={13} />
                Entry logged
              </span>
            )}
          </div>

          {/* Platform selector pills */}
          <div className="space-y-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted block">Platform</span>
            <div className="grid grid-cols-2 gap-2">
              {CODING_PLATFORMS.map(p => {
                const isSelected = platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPlatform(p.id);
                      playClick();
                    }}
                    className={clsx(
                      'min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium transition-all flex items-center justify-center gap-2 cursor-pointer tap-press whitespace-nowrap',
                      isSelected
                        ? 'bg-bg-surface text-text-main font-semibold shadow-sm'
                        : 'bg-bg-base border-border-subtle text-text-muted hover:text-text-main hover:border-border-strong'
                    )}
                    style={isSelected ? { borderColor: p.color, backgroundColor: p.bgColor } : undefined}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-text-muted/90">{activePlatformMeta.description}</p>
          </div>

          {platform === 'others' && (
            <div className="space-y-1.5 animate-fade-in">
              <label htmlFor="coding-custom-platform" className="text-[11px] font-medium uppercase tracking-wider text-text-muted block">
                Custom Platform <span className="opacity-60">(optional)</span>
              </label>
              <input
                id="coding-custom-platform"
                type="text"
                value={customPlatform}
                onChange={e => setCustomPlatform(e.target.value)}
                placeholder="e.g. Codeforces, CSES, GeeksforGeeks, AtCoder"
                className="w-full bg-bg-surface border border-border-strong rounded-xl px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm text-text-main placeholder:text-text-muted/50 focus:outline-none focus:border-text-muted"
              />
            </div>
          )}

          {/* Date + Count + Presets */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="coding-log-date" className="text-[11px] font-medium uppercase tracking-wider text-text-muted block">
                Date
              </label>
              <input
                id="coding-log-date"
                type="date"
                value={entryDate}
                onChange={e => setEntryDate(e.target.value)}
                className="w-full bg-bg-surface border border-border-strong rounded-xl px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm text-text-main font-mono focus:outline-none focus:border-text-muted"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="coding-log-count" className="text-[11px] font-medium uppercase tracking-wider text-text-muted block">
                Questions Solved
              </label>
              <div className="flex items-center gap-2 min-w-0">
                <input
                  id="coding-log-count"
                  type="number"
                  min={1}
                  max={200}
                  value={count}
                  onChange={e => setCount(e.target.value)}
                  placeholder="1"
                  className="w-20 shrink-0 bg-bg-surface border border-border-strong rounded-xl px-3 py-2.5 min-h-[44px] text-base sm:text-sm text-text-main font-mono tabular-nums text-center focus:outline-none focus:border-text-muted"
                />
                <div className="grid grid-cols-4 gap-1.5 flex-1 min-w-0">
                  {[1, 2, 3, 5].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCount(String(preset))}
                      className={clsx(
                        'min-h-[44px] rounded-xl border text-xs font-mono font-semibold transition-all cursor-pointer tap-press',
                        count === String(preset)
                          ? 'bg-text-main text-bg-base border-text-main'
                          : 'bg-bg-surface border-border-subtle text-text-muted hover:text-text-main hover:border-border-strong'
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Optional Note */}
          <div className="space-y-1.5">
            <label htmlFor="coding-log-notes" className="text-[11px] font-medium uppercase tracking-wider text-text-muted block">
              Topics / Problem Names <span className="opacity-60">(optional)</span>
            </label>
            <input
              id="coding-log-notes"
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Two Sum, Binary Search on Answer, Starters 142 Div 3"
              className="w-full bg-bg-surface border border-border-strong rounded-xl px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm text-text-main placeholder:text-text-muted/50 focus:outline-none focus:border-text-muted"
            />
          </div>

          {errorMsg && (
            <div className="px-3 py-2 rounded-xl bg-accent-red-bg border border-accent-red/30 text-accent-red text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-text-main text-bg-base text-sm font-semibold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer tap-press shadow-sm"
          >
            <Plus size={16} />
            <span>Log Questions</span>
          </button>
        </form>

        {/* Right: Monthly Platform Breakdown */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-6 bg-bg-base/60 border border-border-subtle rounded-2xl p-5 sm:p-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-text-muted">
              <Layers size={12} />
              <span>Platform Split</span>
            </div>
            <p className="text-xs text-text-muted">
              Distribution across judges for {format(currentDate, 'MMMM yyyy')}
            </p>
          </div>

          {/* Mini Bar Chart */}
          <div className="h-[160px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={platformTotals} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="shortLabel"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                />
                <Tooltip content={<BreakdownTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={40}>
                  {platformTotals.map(entry => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Compact Platform Rows */}
          <div className="grid grid-cols-2 gap-2.5">
            {platformTotals.map(p => (
              <div
                key={p.id}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-bg-surface border border-border-subtle"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                  <span className="text-xs font-medium text-text-main truncate">{p.shortLabel}</span>
                </div>
                <div className="font-mono tabular-nums text-xs font-semibold text-text-main shrink-0">
                  {p.count}
                  <span className="text-[10px] text-text-muted font-normal ml-1">{p.share}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* History List */}
      <div className="pt-6 border-t border-border-subtle space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-semibold tracking-[0.18em] uppercase text-text-muted">
            Questions History ({sortedLogs.length})
          </h3>
          {sortedLogs.length > 0 && (
            <span className="text-xs text-text-muted">Edit counts or platform inline</span>
          )}
        </div>

        {sortedLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-strong py-10 text-center text-sm text-text-muted">
            No coding questions logged for {format(currentDate, 'MMMM yyyy')} yet.
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {sortedLogs.map(log => {
              const meta = getCodingPlatformMeta(log.platform);
              const displayLabel = log.platform === 'others' && log.customPlatform
                ? `${meta.label} · ${log.customPlatform}`
                : meta.label;
              return (
                <div
                  key={log.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3 bg-bg-base/70 border border-border-subtle hover:border-border-strong rounded-xl p-3 text-sm transition-colors"
                >
                  <span className="font-mono tabular-nums text-xs text-text-muted shrink-0 min-w-[78px]">
                    {format(parseISO(`${log.date}T12:00:00`), 'MMM d, EEE')}
                  </span>

                  <select
                    aria-label={`Platform for coding log on ${log.date}`}
                    value={log.platform}
                    onChange={e => handleUpdatePlatform(log.id, e.target.value as CodingPlatform)}
                    className="bg-bg-surface border border-border-strong rounded-lg px-2.5 py-1.5 min-h-[38px] text-xs font-medium text-text-main outline-none cursor-pointer"
                    style={{ borderColor: `color-mix(in srgb, ${meta.color} 40%, var(--border-strong))` }}
                  >
                    {CODING_PLATFORMS.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={1}
                      max={200}
                      aria-label={`Question count for ${displayLabel} on ${log.date}`}
                      value={log.count}
                      onChange={e => handleUpdateCount(log.id, parseInt(e.target.value, 10))}
                      className="w-16 bg-bg-surface border border-border-strong rounded-lg px-2 py-1.5 min-h-[38px] text-xs font-mono tabular-nums font-semibold text-text-main text-center outline-none focus:border-text-muted"
                    />
                    <span className="text-xs text-text-muted">Q</span>
                  </div>

                  <div className="min-w-0 flex-1 text-xs text-text-muted truncate">
                    {log.platform === 'others' && log.customPlatform && (
                      <span
                        className="inline-block px-2 py-0.5 rounded-md font-mono text-[10px] mr-2 font-medium"
                        style={{ color: meta.color, backgroundColor: meta.bgColor }}
                      >
                        {log.customPlatform}
                      </span>
                    )}
                    {log.notes && <span>{log.notes}</span>}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteLog(log.id)}
                    className="ml-auto w-9 h-9 min-w-[36px] min-h-[36px] flex items-center justify-center text-text-muted hover:text-accent-red hover:bg-accent-red-bg rounded-lg transition-colors cursor-pointer tap-press shrink-0"
                    aria-label={`Delete coding entry on ${log.date}`}
                    title="Delete entry"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
