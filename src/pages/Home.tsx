import { useEffect, useState, useMemo } from 'react';
import { LevelUpCelebration } from '../components/LevelUpCelebration';
import { Link } from 'react-router-dom';
import { PenTool, CheckSquare, Target, LineChart, Flame, Code, Code2, Snowflake, Dumbbell, X, Check, Clock, Plus, CheckCircle2, Edit2, Trash2, Calendar, ArrowUpRight } from 'lucide-react';
import { TodoList } from '../components/TodoList';
import { format } from 'date-fns';
import { useStreak } from '../hooks/useStreak';
import { calculateFitnessXPForLogs } from '../hooks/useLevelSystem';
import { useLevelSystem, DEFAULT_DEV_RANKS, DEFAULT_FIT_RANKS } from '../hooks/useLevelSystem';
import { getSettings, saveSettings } from '../utils/settings';
import { formatTime12h, isCurrentSlot } from '../utils/scheduleDefaults';
import { CODING_PLATFORMS } from '../utils/codingPlatforms';
import clsx from 'clsx';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type CodingPlatform } from '../db';
import { getTodayStr } from '../utils/dateUtils';

import { useSound } from '../hooks/useSound';
import { auth } from '../firebase';
import { deleteDocumentFromCloud } from '../services/cloudSync';

export function Home() {
  const { playSuccess, playClick, playThump } = useSound();
  const { streak, freezesOwned, freezeUsedToday, isLoading: streakLoading } = useStreak();
  const { dev, fitness, totalHours, totalReps, isLoading: levelsLoading } = useLevelSystem();
  
  const todayStr = getTodayStr();
  const [currentSettings, setCurrentSettings] = useState(() => getSettings());
  const [levelModal, setLevelModal] = useState<'dev' | 'fit' | null>(null);
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [showWinterArcRules, setShowWinterArcRules] = useState(false);
  const [isEditingWinterRules, setIsEditingWinterRules] = useState(false);
  const [editSeasonName, setEditSeasonName] = useState(() => getSettings().seasonName);
  const [editRulesList, setEditRulesList] = useState<string[]>(() => [...getSettings().winterArcRules]);
  const [showTodosModal, setShowTodosModal] = useState(false);
  const [levelUpData, setLevelUpData] = useState<{type: 'dev' | 'fit' | 'streak', level: number, title: string} | null>(null);
  
  const todaysTodos = useLiveQuery(async () => {
    return await db.tasks.where('date').equals(todayStr).toArray();
  }, [todayStr]) || [];
  
  const completedTodosCount = todaysTodos.filter(t => t.completed).length;

  const allScheduleSlots = useLiveQuery(async () => {
    return await db.scheduleSlots.toArray();
  }) || [];

  const currentDayOfWeek = useMemo(() => new Date().getDay(), []);

  const todayScheduleSlots = useMemo(() => {
    const daySpecific = allScheduleSlots.filter(s => s.dayOfWeek === currentDayOfWeek);
    const slots = daySpecific.length > 0 
      ? daySpecific 
      : allScheduleSlots.filter(s => s.dayOfWeek === -1 || s.dayOfWeek === undefined);
    return [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [allScheduleSlots, currentDayOfWeek]);

  const activeSlot = useMemo(() => {
    return todayScheduleSlots.find(s => isCurrentSlot(s.startTime, s.endTime)) || null;
  }, [todayScheduleSlots]);

  const nextSlot = useMemo(() => {
    if (!activeSlot) {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      return todayScheduleSlots.find(s => {
        const [sh, sm] = s.startTime.split(':').map(Number);
        return sh * 60 + sm > currentMinutes;
      }) || null;
    }
    const idx = todayScheduleSlots.findIndex(s => s.id === activeSlot.id);
    return idx >= 0 && idx < todayScheduleSlots.length - 1 ? todayScheduleSlots[idx + 1] : null;
  }, [todayScheduleSlots, activeSlot]);


  useEffect(() => {
    if (levelsLoading) return;
    
    const stored = parseInt(localStorage.getItem('v3_ack_dev_level') || '0', 10);
    if (stored === 0) {
      localStorage.setItem('v3_ack_dev_level', dev.level.toString());
    } else if (dev.level > stored) {
      setTimeout(() => setLevelUpData({ type: 'dev', level: dev.level, title: dev.title }), 0);
      localStorage.setItem('v3_ack_dev_level', dev.level.toString());
    }
  }, [dev.level, dev.title, levelsLoading]);

  useEffect(() => {
    if (levelsLoading) return;
    
    const stored = parseInt(localStorage.getItem('v3_ack_fit_level') || '0', 10);
    if (stored === 0) {
      localStorage.setItem('v3_ack_fit_level', fitness.level.toString());
    } else if (fitness.level > stored) {
      setTimeout(() => setLevelUpData({ type: 'fit', level: fitness.level, title: fitness.title }), 0);
      localStorage.setItem('v3_ack_fit_level', fitness.level.toString());
    }
  }, [fitness.level, fitness.title, levelsLoading]);

  useEffect(() => {
    if (streakLoading) return;
    
    const stored = parseInt(localStorage.getItem('v3_ack_streak') || '0', 10);
    if (stored === 0) {
      localStorage.setItem('v3_ack_streak', streak.toString());
    } else if (streak > stored && streak > 0 && streak % 7 === 0) {
      setTimeout(() => setLevelUpData({ type: 'streak', level: streak, title: 'Streak Milestone' }), 0);
      localStorage.setItem('v3_ack_streak', streak.toString());
    } else if (streak > stored) {
      localStorage.setItem('v3_ack_streak', streak.toString());
    }
  }, [streak, streakLoading]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (document.activeElement?.tagName || '').toUpperCase();
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag) || (document.activeElement as HTMLElement)?.isContentEditable;
      if (e.key.toLowerCase() === 'escape' || (e.key.toLowerCase() === 'backspace' && !isInput)) {
        if (levelModal !== null || showStreakModal || levelUpData !== null || showWinterArcRules || showTodosModal) {
          e.preventDefault();
          e.stopPropagation();
          setLevelModal(null);
          setShowStreakModal(false);
          setLevelUpData(null);
          setShowWinterArcRules(false);
          setShowTodosModal(false);
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [levelModal, showStreakModal, levelUpData, showWinterArcRules, showTodosModal]);

  
  // Data for Streak Requirement breakdown
  const activeExercises = useLiveQuery(async () => {
    const exs = await db.exercises.toArray();
    return exs.filter(ex => !ex.archived);
  }, []) || [];
  
  const activeHabits = useLiveQuery(async () => {
    const habits = await db.habits.toArray();
    return habits.filter(h => (!h.startDate || h.startDate <= todayStr) && !h.archived);
  }, [todayStr]) || [];
  const todaysExerciseLogs = useLiveQuery(() => db.exerciseLogs.where('date').equals(todayStr).toArray()) || [];
  const todaysHabitLogs = useLiveQuery(() => db.habitLogs.where('date').equals(todayStr).toArray()) || [];
  const todaysHourLogs = useLiveQuery(() => db.hourLogs.where('date').equals(todayStr).toArray()) || [];
  const hourCategories = useLiveQuery(() => db.hourCategories.toArray()) || [];
  const todaysCodingLogs = useLiveQuery(() => db.codingLogs.where('date').equals(todayStr).toArray(), [todayStr]) || [];
  const todayEntry = useLiveQuery(() => db.dayEntries.get(todayStr), [todayStr]);
  const allGoals = useLiveQuery(() => db.goals.toArray()) || [];

  const [quickHours, setQuickHours] = useState('1');
  const [quickCat, setQuickCat] = useState('');
  const [quickLogFeedback, setQuickLogFeedback] = useState<'added' | 'reduced' | null>(null);

  const [quickPlatform, setQuickPlatform] = useState<CodingPlatform>('leetcode');
  const [quickQuestions, setQuickQuestions] = useState('1');
  const [quickCodingFeedback, setQuickCodingFeedback] = useState(false);

  const todaysTotalQuestions = todaysCodingLogs.reduce((acc, log) => acc + (log.count || 0), 0);
  const completedHabitsToday = todaysHabitLogs.filter(l => l.status === 'completed').length;
  const completedSlotsToday = todayScheduleSlots.filter(s => s.completedDates?.includes(todayStr)).length;
  const hasTodayHighlight = Boolean(todayEntry?.highlight && todayEntry.highlight.trim().length > 0);

  const handleQuickCodingLog = async (countToAdd?: number) => {
    const val = countToAdd !== undefined ? countToAdd : parseInt(quickQuestions, 10);
    if (isNaN(val) || val < 1 || val > 200) return;

    await db.codingLogs.add({
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
      date: todayStr,
      platform: quickPlatform,
      count: val,
      createdAt: new Date().toISOString()
    });
    playSuccess();
    setQuickCodingFeedback(true);
    setTimeout(() => setQuickCodingFeedback(false), 2000);
  };

  const handleQuickLog = async (hoursToAdd?: number) => {
    const val = hoursToAdd !== undefined ? hoursToAdd : parseFloat(quickHours);
    if (isNaN(val) || val === 0) return;

    const activeCats = hourCategories.filter(c => !c.archived);
    const catName = quickCat || (activeCats[0]?.name || 'Deep Work');

    if (val > 0) {
      await db.hourLogs.add({
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
        date: todayStr,
        activity: catName,
        hours: val
      });
      playSuccess();
      setQuickLogFeedback('added');
      setTimeout(() => setQuickLogFeedback(null), 2200);
    } else {
      // Deducting hours (val < 0, e.g. -0.5, -1)
      const dateLogs = await db.hourLogs.where('date').equals(todayStr).toArray();
      // Target logs matching the selected category first
      let targetLogs = dateLogs.filter(l => l.activity === catName);
      if (targetLogs.length === 0) {
        targetLogs = dateLogs;
      }

      const totalAvailable = targetLogs.reduce((acc, l) => acc + l.hours, 0);
      if (totalAvailable <= 0) {
        playThump();
        return;
      }

      let toDeduct = Math.min(Math.abs(val), totalAvailable);
      const logsToProcess = [...targetLogs].reverse();

      for (const log of logsToProcess) {
        if (toDeduct <= 0) break;
        if (log.hours <= toDeduct + 0.001) {
          await db.hourLogs.delete(log.id);
          if (auth.currentUser) {
            deleteDocumentFromCloud(auth.currentUser.uid, 'hourLogs', log.id).catch(() => {});
          }
          toDeduct -= log.hours;
        } else {
          const remaining = Math.round((log.hours - toDeduct) * 100) / 100;
          await db.hourLogs.update(log.id, { hours: remaining });
          toDeduct = 0;
        }
      }

      playClick();
      setQuickLogFeedback('reduced');
      setTimeout(() => setQuickLogFeedback(null), 2200);
    }
  };

  const handleSaveWinterRules = () => {
    const validRules = editRulesList.filter(r => r.trim() !== '');
    const updated = {
      ...currentSettings,
      seasonName: editSeasonName.trim() || 'Season 1',
      winterArcRules: validRules
    };
    saveSettings(updated);
    setCurrentSettings(getSettings());
    setIsEditingWinterRules(false);
    playSuccess();
  };
  
  let habitScore = 0;
  todaysHabitLogs.forEach(log => {
    if (log.status === 'completed') habitScore += 1.0;
    else if (log.status === 'partial') habitScore += 0.5;
  });
  const settings = currentSettings;
  const targetPercent = settings.streakTargetHabitPercent / 100;
  const habitConditionMet = activeHabits.length > 0 ? (habitScore / activeHabits.length >= targetPercent) : true;
  
  const todaysTotalHours = todaysHourLogs.reduce((acc, log) => acc + log.hours, 0);
  const hoursConditionMet = todaysTotalHours >= settings.streakTargetHours;

  // Evaluate Fitness Streak Condition based on settings
  const totalRepsToday = todaysExerciseLogs.reduce((acc, log) => acc + log.reps, 0);
  const completedExerciseCount = todaysExerciseLogs.filter(log => log.reps > 0).length;
  
  const todaysFitnessXP = calculateFitnessXPForLogs(todaysExerciseLogs, activeExercises);
  let fitnessConditionMet = true;
  if (settings.streakFitnessRequirementType === 'count') {
    fitnessConditionMet = completedExerciseCount >= settings.streakFitnessRequirementValue;
  } else if (settings.streakFitnessRequirementType === 'reps') {
    fitnessConditionMet = totalRepsToday >= settings.streakFitnessRequirementValue;
  } else if (settings.streakFitnessRequirementType === 'xp') {
    fitnessConditionMet = todaysFitnessXP >= settings.streakFitnessRequirementValue;
  } else {
    // 'all'
    fitnessConditionMet = activeExercises.every(ex => {
      const reps = todaysExerciseLogs.find(l => l.exerciseId === ex.id)?.reps || 0;
      return reps > 0;
    });
  }

  // We still calculate pendingExercises to show what hasn't been started for the UI checklist
  const pendingExercises = activeExercises.filter(ex => {
    const reps = todaysExerciseLogs.find(l => l.exerciseId === ex.id)?.reps || 0;
    return reps === 0;
  });
  
  const devTitle = dev.title;
  const fitTitle = fitness.title;

  return (
    <div className="flex flex-col gap-12 md:gap-16 animate-fade-in max-w-4xl mx-auto pt-4 relative">
      
      <header className="text-center space-y-6 relative pt-2 sm:pt-6">
        <div className="flex items-center justify-center gap-2.5 flex-wrap">
          <button 
            onClick={() => setShowWinterArcRules(true)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-border-subtle bg-bg-surface/80 text-text-muted text-[11px] font-mono font-medium tracking-[0.18em] uppercase hover:border-accent-blue/50 hover:text-text-main transition-colors cursor-pointer tap-press"
          >
            <Snowflake size={11} className="text-accent-blue" />
            <span>{settings.seasonName}</span>
          </button>
          
          <button 
            onClick={() => setShowTodosModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-border-subtle bg-bg-surface/80 text-text-muted text-[11px] font-mono font-medium tracking-[0.18em] uppercase hover:border-accent-green/50 hover:text-text-main transition-colors cursor-pointer tap-press"
          >
            <CheckSquare size={11} className={todaysTodos.length > 0 && completedTodosCount === todaysTodos.length ? "text-accent-green" : "text-text-muted"} />
            <span>Todos {todaysTodos.length > 0 && `· ${completedTodosCount}/${todaysTodos.length}`}</span>
          </button>
        </div>

        <div className="space-y-2.5">
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-serif font-normal text-text-main tracking-[-0.025em] leading-[1.02]">
            <span className="marker-highlight italic">{format(new Date(), 'EEEE')}</span>
            <span className="text-text-muted/50">,</span>{' '}
            <br className="sm:hidden" />
            <span>{format(new Date(), 'MMMM do')}</span>
          </h1>
          <p className="text-text-muted uppercase tracking-[0.28em] text-[11px] font-mono font-medium">
            Daily execution &amp; deliberate progress
          </p>
        </div>
        
        <div className="flex flex-col md:flex-row items-center justify-center gap-3 sm:gap-3.5 pt-3 animate-slide-up">
          <button 
            onClick={() => setShowStreakModal(true)}
            className={clsx(
              "flex items-center gap-2.5 px-5 py-2.5 min-h-[46px] rounded-full border text-xs font-mono font-semibold tracking-[0.16em] uppercase transition-all duration-300 cursor-pointer hover:border-accent-yellow relative tap-press tabular-nums",
              streak > 0 && "animate-streak-pulse",
              freezeUsedToday 
                ? "border-accent-blue bg-accent-blue/10 text-accent-blue"
                : streak > 0 
                  ? "border-accent-yellow bg-accent-yellow-bg text-accent-yellow"
                  : "border-border-strong bg-bg-surface text-text-muted hover:text-text-main"
            )}>
            {freezeUsedToday ? (
              <Snowflake size={17} className="text-accent-blue animate-pulse" />
            ) : (
              <Flame 
                size={17} 
                className={clsx(
                  "transition-all duration-500",
                  streak > 0 ? "fill-accent-yellow text-accent-yellow animate-fire" : "text-text-muted"
                )} 
              />
            )}
            
            <span>{streak} Day {freezeUsedToday ? 'Frozen' : 'Streak'}</span>

            {/* Freeze Tokens Indicators */}
            {freezesOwned > 0 && !freezeUsedToday && (
              <div className="flex gap-0.5 ml-1 opacity-80">
                {Array.from({ length: freezesOwned }).map((_, i) => (
                  <Snowflake key={i} size={11} className="text-accent-blue fill-accent-blue/20" />
                ))}
              </div>
            )}
          </button>

          <div className="flex flex-wrap sm:flex-nowrap gap-2.5 sm:gap-3 w-full sm:w-auto">
            <button onClick={() => setLevelModal('dev')} className="editorial-card flex-1 sm:flex-none min-h-[46px] flex items-center gap-3 px-4 sm:px-5 py-2 rounded-full hover:border-accent-blue/70 cursor-pointer text-left tap-press">
              <Code size={16} className="text-accent-blue shrink-0" />
              <div className="flex flex-col">
                <span className="text-[10px] font-mono uppercase font-semibold tracking-wider text-text-muted leading-none tabular-nums">Dev Lvl {dev.level}</span>
                <div className="w-16 sm:w-20 h-1 bg-border-strong rounded-full mt-1.5 overflow-hidden shimmer-sweep">
                  <div className="h-full bg-accent-blue transition-all duration-1000" style={{ width: `${dev.progress}%` }} />
                </div>
              </div>
            </button>

            <button onClick={() => setLevelModal('fit')} className="editorial-card flex-1 sm:flex-none min-h-[46px] flex items-center gap-3 px-4 sm:px-5 py-2 rounded-full hover:border-accent-green/70 cursor-pointer text-left tap-press">
              <Dumbbell size={16} className="text-accent-green shrink-0" />
              <div className="flex flex-col">
                <span className="text-[10px] font-mono uppercase font-semibold tracking-wider text-text-muted leading-none tabular-nums">Fit Lvl {fitness.level}</span>
                <div className="w-16 sm:w-20 h-1 bg-border-strong rounded-full mt-1.5 overflow-hidden shimmer-sweep">
                  <div className="h-full bg-accent-green transition-all duration-1000" style={{ width: `${fitness.progress}%` }} />
                </div>
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Clean Empty State Banner (No Presets) */}
      {activeHabits.length === 0 && (
        <div className="editorial-card p-5 sm:p-6 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in">
          <div>
            <h3 className="text-lg font-serif text-text-main">No Habits Configured</h3>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">Your habit dashboard is currently empty. Add your own custom routines to begin tracking.</p>
          </div>
          <Link
            to="/habits/productivity"
            className="min-h-[44px] px-4 py-2 bg-text-main text-bg-base font-semibold text-xs rounded-xl hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 shrink-0 tap-press"
          >
            <Plus size={14} />
            <span>Create Habits</span>
          </Link>
        </div>
      )}

      {/* Unified Quick-Log Command Dock (Hours + Coding Questions) */}
      <section className="editorial-card rounded-3xl overflow-hidden divide-y divide-border-subtle/80 animate-fade-in">
        {/* Row 1: Quick Work Hours */}
        <div className="p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-blue-bg text-accent-blue flex items-center justify-center shrink-0">
              <Clock size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-text-muted">Quick Work Log</span>
                {quickLogFeedback && (
                  <span className={clsx(
                    "text-[11px] font-medium flex items-center gap-1 animate-fade-in",
                    quickLogFeedback === 'reduced' ? "text-accent-yellow" : "text-accent-green"
                  )}>
                    <CheckCircle2 size={12} /> {quickLogFeedback === 'reduced' ? 'Reduced!' : 'Logged!'}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-text-main mt-0.5 tabular-nums">
                Today: <span className="font-mono font-semibold text-accent-blue">{todaysTotalHours}h</span>
                <span className="text-text-muted font-normal text-xs ml-1">/ {settings.streakTargetHours}h target</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hourCategories.filter(c => !c.archived).length > 0 && (
              <select
                value={quickCat}
                onChange={e => setQuickCat(e.target.value)}
                id="quick-log-category"
                aria-label="Select study category for quick log"
                className="bg-bg-base border border-border-strong rounded-xl px-3 py-2 min-h-[42px] text-base sm:text-xs text-text-main outline-none focus:border-text-muted cursor-pointer"
              >
                {hourCategories.filter(c => !c.archived).map(cat => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleQuickLog(-1)}
                aria-label="Reduce 1.0 hour"
                className="min-h-[42px] px-2.5 sm:px-3 py-2 bg-bg-base border border-border-subtle hover:border-accent-red/50 hover:text-accent-red rounded-xl text-xs font-mono font-semibold text-text-muted transition-colors cursor-pointer tap-press"
              >
                -1h
              </button>
              <button
                type="button"
                onClick={() => handleQuickLog(-0.5)}
                aria-label="Reduce 0.5 hours"
                className="min-h-[42px] px-2.5 sm:px-3 py-2 bg-bg-base border border-border-subtle hover:border-accent-red/50 hover:text-accent-red rounded-xl text-xs font-mono font-semibold text-text-muted transition-colors cursor-pointer tap-press"
              >
                -0.5h
              </button>
              <button
                type="button"
                onClick={() => handleQuickLog(0.5)}
                aria-label="Quick log 0.5 hours"
                className="min-h-[42px] px-2.5 sm:px-3 py-2 bg-bg-base border border-border-subtle hover:border-text-muted rounded-xl text-xs font-mono font-semibold text-text-main transition-colors cursor-pointer tap-press"
              >
                +0.5h
              </button>
              <button
                type="button"
                onClick={() => handleQuickLog(1)}
                aria-label="Quick log 1.0 hour"
                className="min-h-[42px] px-2.5 sm:px-3 py-2 bg-bg-base border border-border-subtle hover:border-text-muted rounded-xl text-xs font-mono font-semibold text-text-main transition-colors cursor-pointer tap-press"
              >
                +1h
              </button>
              <button
                type="button"
                onClick={() => handleQuickLog(2)}
                aria-label="Quick log 2.0 hours"
                className="min-h-[42px] px-2.5 sm:px-3 py-2 bg-bg-base border border-border-subtle hover:border-text-muted rounded-xl text-xs font-mono font-semibold text-text-main transition-colors cursor-pointer tap-press"
              >
                +2h
              </button>
            </div>

            <div className="flex items-center gap-1.5 pl-1 border-l border-border-subtle">
              <input
                type="number"
                step="0.5"
                min="-24"
                max="24"
                value={quickHours}
                onChange={e => setQuickHours(e.target.value)}
                placeholder="Hrs"
                id="quick-log-hours"
                aria-label="Custom hours for quick log"
                className="w-16 min-h-[42px] bg-bg-base border border-border-strong rounded-xl px-2 py-2 text-base sm:text-xs text-text-main font-mono tabular-nums text-center outline-none focus:border-text-muted"
              />
              <button
                type="button"
                onClick={() => handleQuickLog()}
                aria-label="Log custom hours"
                className="min-h-[42px] px-4 py-2 bg-text-main text-bg-base rounded-xl text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer shrink-0 tap-press"
              >
                Log
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Quick Coding Questions Log */}
        <div className="p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-bg-base/25">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-yellow-bg text-accent-yellow flex items-center justify-center shrink-0">
              <Code2 size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.2em] text-text-muted">Coding Questions</span>
                {quickCodingFeedback && (
                  <span className="text-[11px] font-medium text-accent-green flex items-center gap-1 animate-fade-in">
                    <CheckCircle2 size={12} /> Logged!
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-text-main mt-0.5 tabular-nums flex items-center gap-2">
                <span>
                  Today: <span className="font-mono font-semibold text-accent-yellow">{todaysTotalQuestions}</span>
                  <span className="text-text-muted font-normal text-xs ml-1">solved</span>
                </span>
                <Link to="/habits/study#coding-questions" className="text-[11px] font-mono text-text-muted hover:text-text-main transition-colors">
                  Full log →
                </Link>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={quickPlatform}
              onChange={e => setQuickPlatform(e.target.value as CodingPlatform)}
              id="quick-coding-platform"
              aria-label="Select coding platform"
              className="bg-bg-base border border-border-strong rounded-xl px-3 py-2 min-h-[42px] text-base sm:text-xs text-text-main outline-none focus:border-text-muted cursor-pointer"
            >
              {CODING_PLATFORMS.map(p => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleQuickCodingLog(n)}
                  aria-label={`Quick log ${n} coding questions`}
                  className="min-h-[42px] px-3 py-2 bg-bg-base border border-border-subtle hover:border-accent-yellow/60 hover:text-accent-yellow rounded-xl text-xs font-mono font-semibold text-text-main transition-colors cursor-pointer tap-press"
                >
                  +{n}Q
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 pl-1 border-l border-border-subtle">
              <input
                type="number"
                min={1}
                max={200}
                value={quickQuestions}
                onChange={e => setQuickQuestions(e.target.value)}
                placeholder="Q"
                id="quick-coding-count"
                aria-label="Custom coding questions count"
                className="w-16 min-h-[42px] bg-bg-base border border-border-strong rounded-xl px-2 py-2 text-base sm:text-xs text-text-main font-mono tabular-nums text-center outline-none focus:border-text-muted"
              />
              <button
                type="button"
                onClick={() => handleQuickCodingLog()}
                aria-label="Log custom coding questions"
                className="min-h-[42px] px-4 py-2 bg-text-main text-bg-base rounded-xl text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer shrink-0 tap-press"
              >
                Log
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Active Schedule Focus Block Banner */}
      <div className="w-full">
        <Link 
          to="/highlight/planner"
          className="group block p-4 sm:p-5 rounded-3xl editorial-card hover-lift tap-press"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-accent-blue-bg text-accent-blue flex items-center justify-center shrink-0">
                <Calendar size={19} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-text-muted">
                    Schedule &amp; Focus Block
                  </span>
                  {activeSlot ? (
                    <span className="px-2 py-0.5 rounded-full bg-accent-blue-bg text-accent-blue font-mono text-[9px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent-blue animate-pulse" />
                      Active Now
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-text-muted tabular-nums">
                      {completedSlotsToday}/{todayScheduleSlots.length} done today
                    </span>
                  )}
                </div>
                <h3 className="text-lg sm:text-xl font-serif text-text-main group-hover:text-accent-blue transition-colors mt-0.5">
                  {activeSlot 
                    ? activeSlot.title 
                    : nextSlot 
                      ? `Next: ${nextSlot.title}` 
                      : 'View Daily Routine & Focus Slots'}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:self-center">
              {(activeSlot || nextSlot) && (
                <span className="font-mono tabular-nums text-xs font-medium px-3 py-1 rounded-lg bg-bg-base border border-border-subtle text-text-main">
                  {formatTime12h(activeSlot ? activeSlot.startTime : nextSlot!.startTime)} – {formatTime12h(activeSlot ? activeSlot.endTime : nextSlot!.endTime)}
                </span>
              )}
              <span className="text-xs font-medium text-accent-blue inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                Planner →
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Editorial 4-Hub Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        
        <Link to="/highlight" className="group editorial-card hover-lift tap-press p-7 sm:p-9 rounded-3xl flex flex-col justify-between gap-8">
          <div className="flex items-start justify-between">
            <div className="w-14 h-14 rounded-2xl bg-accent-red-bg text-accent-red flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
              <PenTool size={24} strokeWidth={1.6} />
            </div>
            <div className="flex items-center gap-2 text-text-muted">
              <span className="font-mono text-[11px] tracking-wider opacity-50">01</span>
              <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl sm:text-[1.85rem] font-serif text-text-main leading-tight mb-2">Highlights &amp; Schedule</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                Daily highlight journal and structured 7-day focus block routine.
              </p>
            </div>
            <div className="pt-3 border-t border-border-subtle/60 flex items-center justify-between text-[11px] font-mono text-text-muted">
              <span>{hasTodayHighlight ? '✓ Win logged today' : 'Pending reflection'}</span>
              <span className="opacity-60 tabular-nums">{completedSlotsToday}/{todayScheduleSlots.length} blocks</span>
            </div>
          </div>
        </Link>

        <Link to="/habits" className="group editorial-card hover-lift tap-press p-7 sm:p-9 rounded-3xl flex flex-col justify-between gap-8">
          <div className="flex items-start justify-between">
            <div className="w-14 h-14 rounded-2xl bg-accent-green-bg text-accent-green flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
              <CheckSquare size={24} strokeWidth={1.6} />
            </div>
            <div className="flex items-center gap-2 text-text-muted">
              <span className="font-mono text-[11px] tracking-wider opacity-50">02</span>
              <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl sm:text-[1.85rem] font-serif text-text-main leading-tight mb-2">Habits &amp; Study</h2>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                Consistency matrix, 10-drill workout sets, deep work hours, and coding questions.
              </p>
            </div>
            <div className="pt-3 border-t border-border-subtle/60 flex items-center justify-between text-[11px] font-mono text-text-muted tabular-nums">
              <span>{completedHabitsToday}/{activeHabits.length} habits today</span>
              <span className="text-accent-yellow">{todaysTotalQuestions} Q solved</span>
            </div>
          </div>
        </Link>

        <Link to="/goals" className="group editorial-card hover-lift tap-press p-7 sm:p-9 rounded-3xl flex flex-col justify-between gap-8">
          <div className="flex items-start justify-between">
            <div className="w-14 h-14 rounded-2xl bg-accent-yellow-bg text-accent-yellow flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
              <Target size={24} strokeWidth={1.6} />
            </div>
            <div className="flex items-center gap-2 text-text-muted">
              <span className="font-mono text-[11px] tracking-wider opacity-50">03</span>
              <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl sm:text-[1.85rem] font-serif text-text-main leading-tight mb-2">Goals</h2>
              <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                Target milestones, body metrics, and season objectives.
              </p>
            </div>
            <div className="pt-3 border-t border-border-subtle/60 flex items-center justify-between text-[11px] font-mono text-text-muted tabular-nums">
              <span>{allGoals.length} tracked {allGoals.length === 1 ? 'goal' : 'goals'}</span>
              <span className="opacity-60">{settings.seasonName}</span>
            </div>
          </div>
        </Link>

        <Link to="/logs" className="group editorial-card hover-lift tap-press p-7 sm:p-9 rounded-3xl flex flex-col justify-between gap-8">
          <div className="flex items-start justify-between">
            <div className="w-14 h-14 rounded-2xl bg-accent-blue-bg text-accent-blue flex items-center justify-center group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
              <LineChart size={24} strokeWidth={1.6} />
            </div>
            <div className="flex items-center gap-2 text-text-muted">
              <span className="font-mono text-[11px] tracking-wider opacity-50">04</span>
              <ArrowUpRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl sm:text-[1.85rem] font-serif text-text-main leading-tight mb-2">Logs</h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
                Historical review, monthly calendars, coding archive, and weekly digests.
              </p>
            </div>
            <div className="pt-3 border-t border-border-subtle/60 flex items-center justify-between text-[11px] font-mono text-text-muted tabular-nums">
              <span>{totalHours.toFixed(1)}h total logged</span>
              <span className="opacity-60">Archive</span>
            </div>
          </div>
        </Link>

      </div>

      <div className="text-center pt-8 pb-4">
        <p className="text-[11px] font-mono text-text-muted uppercase tracking-[0.22em] opacity-55">
          Press 1–6 to navigate · Esc to return home
        </p>
      </div>

      {levelModal && (
        <div className="fixed inset-0 bg-bg-base/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setLevelModal(null)}>
          <div className="bg-bg-surface border border-border-strong rounded-3xl p-8 max-w-md w-full shadow-2xl relative" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="level-modal-title">
            <button onClick={() => setLevelModal(null)} className="absolute top-4 sm:top-6 right-4 sm:right-6 w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-main rounded-full hover:bg-bg-base/60 transition-colors cursor-pointer tap-press" aria-label="Close modal">
              <X size={20} />
            </button>
            
            <div className="flex items-center gap-4 mb-6">
              <div className={clsx("w-14 h-14 rounded-full flex items-center justify-center", levelModal === 'dev' ? "bg-accent-blue-bg text-accent-blue" : "bg-accent-green-bg text-accent-green")}>
                {levelModal === 'dev' ? <Code size={24} /> : <Dumbbell size={24} />}
              </div>
              <div>
                <h2 id="level-modal-title" className="text-2xl font-serif text-text-main">
                  {levelModal === 'dev' ? `Dev Level ${dev.level}` : `Fit Level ${fitness.level}`}
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className={clsx("text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded", levelModal === 'dev' ? "bg-accent-blue-bg text-accent-blue" : "bg-accent-green-bg text-accent-green")}>
                    {levelModal === 'dev' ? devTitle : fitTitle}
                  </span>
                  <p className="text-text-muted text-xs">
                    • {levelModal === 'dev' ? `${dev.xp} XP` : `${fitness.xp} XP`}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-bg-base border border-border-subtle rounded-xl p-4">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-3">Lifetime Stats</h3>
                <p className="text-text-main">
                  You have logged <strong className="text-lg mx-1">{levelModal === 'dev' ? totalHours : totalReps}</strong> 
                  {levelModal === 'dev' ? ' hours of learning & coding.' : ' exercise reps.'}
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-text-muted mb-2">
                  <span>Level {levelModal === 'dev' ? dev.level : fitness.level}</span>
                  <span>Level {levelModal === 'dev' ? dev.level + 1 : fitness.level + 1}</span>
                </div>
                <div className="w-full h-3 bg-bg-base border border-border-strong rounded-full overflow-hidden mb-2">
                  <div 
                    className={clsx("h-full transition-all duration-1000", levelModal === 'dev' ? "bg-accent-blue" : "bg-accent-green")} 
                    style={{ width: `${levelModal === 'dev' ? dev.progress : fitness.progress}%` }} 
                  />
                </div>
                <p className="text-xs text-text-muted text-center">
                  {levelModal === 'dev' 
                    ? `${dev.nextLevelBaseXp - dev.xp} XP to next level`
                    : `${fitness.nextLevelBaseXp - fitness.xp} XP to next level`
                  }
                </p>
              </div>

              <div className="mt-6 border-t border-border-strong pt-6">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">Rank Progression</h3>
                <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                  {(levelModal === 'dev' ? DEFAULT_DEV_RANKS : DEFAULT_FIT_RANKS).map((rank, idx, arr) => {
const settings = getSettings();
const dynamicTitle = levelModal === 'dev' ? settings.devRanksNames[idx] : settings.fitRanksNames[idx];
                    const currentLevel = levelModal === 'dev' ? dev.level : fitness.level;
                    const prevMax = idx === 0 ? 1 : arr[idx - 1].max + 1;
                    const isCurrent = currentLevel >= prevMax && currentLevel <= rank.max;
                    const isFuture = currentLevel < prevMax;
                    
                    return (
                      <div key={dynamicTitle || rank.title} className={clsx(
                        "flex items-center justify-between p-3 rounded-xl border",
                        isCurrent ? (levelModal === 'dev' ? "bg-accent-blue-bg border-accent-blue/50" : "bg-accent-green-bg border-accent-green/50") 
                        : isFuture ? "bg-bg-base border-border-subtle opacity-50" 
                        : "bg-bg-base border-border-strong"
                      )}>
                        <div>
                          <span className={clsx("text-sm font-bold", isCurrent ? (levelModal === 'dev' ? "text-accent-blue" : "text-accent-green") : "text-text-main")}>
                            {dynamicTitle || rank.title}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-text-muted">
                          {idx === arr.length - 1 ? `Lv ${prevMax}+` : `Lv ${prevMax}-${rank.max}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showStreakModal && (
        <div className="fixed inset-0 bg-bg-base/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowStreakModal(false)}>
          <div className="bg-bg-surface border border-border-strong rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative max-h-[88vh] flex flex-col" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="streak-requirements-title">
            <button onClick={() => setShowStreakModal(false)} className="absolute top-4 sm:top-5 right-4 sm:right-5 w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-main rounded-full hover:bg-bg-base/60 transition-colors cursor-pointer tap-press" aria-label="Close modal">
              <X size={20} />
            </button>
            
            <div className="flex items-center gap-4 mb-5 shrink-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center bg-accent-yellow-bg text-accent-yellow shrink-0">
                <Flame size={24} />
              </div>
              <div>
                <h2 id="streak-requirements-title" className="text-xl sm:text-2xl font-serif text-text-main">
                  Daily Requirements
                </h2>
                <p className="text-text-muted text-xs sm:text-sm">
                  Requirements to secure your daily streak
                </p>
              </div>
            </div>

            <div className="space-y-4 sm:space-y-5 overflow-y-auto pr-1">
              <div className="bg-bg-base border border-border-subtle rounded-xl p-4">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">Productivity</h3>
                <div className="flex items-center gap-3">
                  {habitConditionMet ? (
                    <div className="w-6 h-6 rounded-full bg-accent-green-bg text-accent-green flex items-center justify-center shrink-0">
                      <Check size={14} strokeWidth={3} />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full border-2 border-border-strong shrink-0"></div>
                  )}
                  <span className={clsx("text-sm", habitConditionMet ? "text-text-muted line-through" : "text-text-main")}>
                    {activeHabits.length > 0 
                      ? `Score 75% (Current: ${habitScore} / ${activeHabits.length} | Need: ${Math.ceil(activeHabits.length * 0.75)})`
                      : "No active habits to track."}
                  </span>
                </div>
              </div>

              <div className="bg-bg-base border border-border-subtle rounded-xl p-4">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">Focus Hours</h3>
                <div className="flex items-center gap-3">
                  {hoursConditionMet ? (
                    <div className="w-6 h-6 rounded-full bg-accent-green-bg text-accent-green flex items-center justify-center shrink-0">
                      <Check size={14} strokeWidth={3} />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-full border-2 border-border-strong shrink-0"></div>
                  )}
                  <span className={clsx("text-sm", hoursConditionMet ? "text-text-muted line-through" : "text-text-main")}>
                    Log at least {settings.streakTargetHours.toFixed(1)} Hours (Current: {todaysTotalHours.toFixed(1)}h)
                  </span>
                </div>
              </div>

              <div className="bg-bg-base border border-border-subtle rounded-xl p-4">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-text-muted">Fitness Tasks</h3>
                    {activeExercises.length > 0 && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-bg-surface border border-border-subtle text-text-muted">
                        {activeExercises.length - pendingExercises.length}/{activeExercises.length}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] uppercase font-bold text-accent-green">
                    {settings.streakFitnessRequirementType === 'count' 
                      ? `Target: ${settings.streakFitnessRequirementValue} Exs` 
                      : settings.streakFitnessRequirementType === 'reps' 
                      ? `Target: ${settings.streakFitnessRequirementValue} Total Reps`
                      : settings.streakFitnessRequirementType === 'xp'
                      ? `Target: ${settings.streakFitnessRequirementValue} XP`
                      : 'Target: All Active'}
                  </span>
                </div>
                {activeExercises.length === 0 ? (
                  <p className="text-sm text-text-muted italic">No active exercises to track.</p>
                ) : (
                  <div className="max-h-48 overflow-y-auto pr-2 space-y-2.5">
                    {activeExercises.map(ex => {
                      const isPending = pendingExercises.some(p => p.id === ex.id);
                      return (
                        <div key={ex.id} className="flex items-center gap-2.5 py-0.5">
                          {!isPending ? (
                            <div className="w-5 h-5 rounded-full bg-accent-green-bg text-accent-green flex items-center justify-center shrink-0">
                              <Check size={12} strokeWidth={3} />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full border-2 border-border-strong shrink-0"></div>
                          )}
                          <span className={clsx("text-xs sm:text-sm truncate", !isPending ? "text-text-muted line-through" : "text-text-main font-medium")}>
                            {ex.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              
              {(!fitnessConditionMet || !habitConditionMet || !hoursConditionMet) ? (
                <p className="text-xs text-accent-red text-center font-medium bg-accent-red-bg py-2 rounded-lg">
                  You must complete these to secure your streak!
                </p>
              ) : (
                <p className="text-xs text-accent-green text-center font-medium bg-accent-green-bg py-2 rounded-lg">
                  All requirements met! Your streak is secured for today.
                </p>
              )}
              
              {/* Streak Freezes Section */}
              <div className="bg-bg-base border border-border-subtle rounded-xl p-4 mt-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-widest text-accent-blue flex items-center gap-2">
                    <Snowflake size={14} /> 
                    Streak Freezes
                  </h3>
                  <div className="flex gap-1">
                    {[1, 2].map((slot) => (
                      <div key={slot} className={clsx("w-3 h-3 rounded-full border", slot <= freezesOwned ? "bg-accent-blue border-accent-blue shadow-[0_0_8px_rgba(59,130,246,0.5)]" : "border-border-strong bg-transparent")}></div>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-text-muted leading-relaxed">
                  Earn 1 freeze for every 7 days of perfect streak (Max 2). Freezes automatically protect your streak from resetting if you miss a day.
                </p>
                {freezeUsedToday && (
                  <p className="text-xs text-accent-blue font-medium mt-3 bg-accent-blue/10 py-1.5 px-3 rounded-md text-center">
                    A freeze was used today to protect your streak!
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {levelUpData && (
        <LevelUpCelebration
          type={levelUpData.type}
          level={levelUpData.level}
          title={levelUpData.title}
          onClose={() => setLevelUpData(null)}
        />
      )}

      {showWinterArcRules && (
        <div className="fixed inset-0 bg-bg-base/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => { setShowWinterArcRules(false); setIsEditingWinterRules(false); }}>
          <div className="bg-bg-surface border border-border-strong rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="winter-arc-rules-title">
            <button onClick={() => { setShowWinterArcRules(false); setIsEditingWinterRules(false); }} className="absolute top-4 sm:top-6 right-4 sm:right-6 w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-main rounded-full hover:bg-bg-base/60 transition-colors cursor-pointer tap-press" aria-label="Close modal">
              <X size={20} />
            </button>
            
            <div className="flex items-center justify-between gap-4 mb-6 pr-8">
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center bg-accent-blue/10 text-accent-blue border border-accent-blue/20 shrink-0">
                  <Snowflake size={24} />
                </div>
                <div>
                  <h2 id="winter-arc-rules-title" className="text-xl sm:text-2xl font-serif text-text-main">
                    {isEditingWinterRules ? 'Edit Season Rules' : `${settings.seasonName} Rules`}
                  </h2>
                  <p className="text-text-muted text-xs sm:text-sm">
                    {isEditingWinterRules ? 'Customize goals and operating rules' : 'Core operating rules for the season'}
                  </p>
                </div>
              </div>

              {!isEditingWinterRules && (
                <button
                  type="button"
                  onClick={() => {
                    setEditSeasonName(settings.seasonName);
                    setEditRulesList([...settings.winterArcRules]);
                    setIsEditingWinterRules(true);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-border-strong hover:bg-bg-base text-accent-blue text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer tap-press"
                  aria-label="Edit season rules"
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {isEditingWinterRules ? (
              <div className="space-y-4 overflow-y-auto pr-1 flex-1">
                <div>
                  <label htmlFor="edit-season-name" className="text-xs font-semibold uppercase tracking-widest text-text-muted block mb-1.5">Season Title</label>
                  <input
                    id="edit-season-name"
                    type="text"
                    value={editSeasonName}
                    onChange={e => setEditSeasonName(e.target.value)}
                    className="w-full bg-bg-base border border-border-strong rounded-xl px-3.5 py-2 min-h-[44px] text-sm text-text-main focus:outline-none"
                    placeholder="e.g. Winter Arc, Summer Sprint"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-widest text-text-muted">Rules & Goals</span>
                    <button
                      type="button"
                      onClick={() => setEditRulesList(prev => [...prev, ''])}
                      className="text-xs font-semibold text-accent-blue hover:underline flex items-center gap-1 cursor-pointer tap-press"
                    >
                      <Plus size={13} />
                      <span>Add Rule</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {editRulesList.map((rule, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="w-6 text-center text-xs font-mono text-accent-blue font-bold shrink-0">{idx + 1}</span>
                        <input
                          type="text"
                          value={rule}
                          onChange={e => {
                            const updated = [...editRulesList];
                            updated[idx] = e.target.value;
                            setEditRulesList(updated);
                          }}
                          placeholder={`Rule #${idx + 1}`}
                          className="flex-1 bg-bg-base border border-border-strong rounded-xl px-3 py-2 min-h-[40px] text-xs sm:text-sm text-text-main focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setEditRulesList(prev => prev.filter((_, i) => i !== idx))}
                          className="w-10 h-10 min-w-[40px] flex items-center justify-center text-text-muted hover:text-accent-red rounded-lg transition-colors cursor-pointer tap-press shrink-0"
                          aria-label={`Delete rule ${idx + 1}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                    {editRulesList.length === 0 && (
                      <p className="text-xs text-text-muted italic text-center py-4">No rules in list. Click "Add Rule" to add one.</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setIsEditingWinterRules(false)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-border-strong text-text-muted hover:text-text-main text-xs font-semibold cursor-pointer tap-press"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveWinterRules}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-text-main text-bg-base text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer tap-press flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="overflow-y-auto pr-1 flex-1">
                <ul className="space-y-3 text-sm font-medium">
                  {settings.winterArcRules.map((rule, idx) => (
                    <li key={idx} className="flex gap-3 sm:gap-4 items-center bg-bg-base border border-border-subtle p-3 rounded-2xl">
                      <span className="text-accent-blue font-bold opacity-80 w-5 text-center shrink-0">{idx + 1}</span>
                      <span className="text-text-main leading-relaxed text-xs sm:text-sm">{rule}</span>
                    </li>
                  ))}
                  {settings.winterArcRules.length === 0 && (
                    <li className="text-center py-6 text-text-muted text-xs italic">
                      No season rules configured yet. Click "Edit" above to add your goals.
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
      {showTodosModal && (
        <div className="fixed inset-0 bg-bg-base/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowTodosModal(false)}>
          <div className="bg-bg-base border border-border-strong rounded-3xl max-w-md w-full shadow-2xl relative overflow-hidden flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="todos-modal-title">
            <div className="p-4 sm:p-6 border-b border-border-subtle flex justify-between items-center bg-bg-surface">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center bg-accent-green/10 text-accent-green border border-accent-green/20">
                  <CheckSquare size={18} />
                </div>
                <h2 id="todos-modal-title" className="text-xl font-serif text-text-main">
                  Daily Objectives
                </h2>
              </div>
              <button onClick={() => setShowTodosModal(false)} className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center text-text-muted hover:text-text-main rounded-full hover:bg-bg-base/60 transition-colors cursor-pointer tap-press" aria-label="Close modal">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar">
              <TodoList date={todayStr} title="Today's Tasks" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
