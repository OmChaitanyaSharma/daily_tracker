import Dexie, { type Table } from 'dexie';

export interface DayEntry {
  date: string; // YYYY-MM-DD (Primary Key)
  mood: 'excellent' | 'good' | 'okay' | 'not-great' | 'bad' | '';
  oneLineSummary: string;
  highlight: string;
  wentWell: string;
  problems: string;
  learned?: string;
  whatIWantToRemember?: string;
  tomorrowPriorities?: string;
  reflection?: string;
  notes?: string;
  subjectiveScore: number;
  objectiveScore: number;
  // Deprecated: webDevHours, studyHours, dsaHours (Moved to HourLog in V3)
  webDevHours?: number;
  studyHours?: number;
  dsaHours?: number;
}

export interface Task {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
}

export interface Habit {
  id: string;
  name: string;
  createdAt: string; // ISO string
  startDate?: string; // YYYY-MM-DD
  archived: boolean;
  order?: number;
  priority?: 1 | 2 | 3; // 1 = High, 2 = Normal, 3 = Low
  frequencyType?: 'daily' | 'specific_days';
  specificDays?: number[]; // 0=Sun, 1=Mon, etc.
}

export interface HabitLog {
  id: string; // UUID
  habitId: string;
  date: string; // YYYY-MM-DD
  status: 'completed' | 'partial' | 'none'; 
}

export interface HourLog {
  id: string; // UUID
  date: string; // YYYY-MM-DD
  activity: string; // Category name matching HourCategory
  hours: number;
}

export interface Goal {
  id: string;
  title: string;
  category: 'end-of-year' | 'health';
  type: 'numeric' | 'count' | 'duration' | 'distance' | 'percentage' | 'qualitative';
  unit?: string;
  targetValue?: string | number;
  startDate: string; // YYYY-MM-DD
  startingValue?: string | number; // Added in V3
  order?: number;
  subCategory?: string;
}

export interface GoalMeasurement {
  id: string; // UUID
  goalId: string;
  date: string; // YYYY-MM-DD
  value: string | number;
  unit?: string; // Stored natively to prevent unit mismatch if Goal unit changes
  notes?: string;
}

export interface HourCategory {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  archived?: boolean;
}

export type ExerciseDifficulty = 'very_easy' | 'easy' | 'medium' | 'hard' | 'very_hard';
export type TrackingType = 'reps' | 'time';

export interface Exercise {
  id: string;
  name: string;
  createdAt: string; // ISO string
  archived: boolean;
  difficulty?: ExerciseDifficulty;
  trackingType?: TrackingType;
  category?: string; // Part A: High-Velocity Impact, Part B: Postural Alignment, Part C: Flexibility
  targetSets?: number;
  targetReps?: string; // e.g. "8 reps", "30 secs", "15 / leg"
  perSetDesc?: string; // e.g. "8 reps", "30s", "15/leg", "45–60s"
  targetRepsNumeric?: number;
  restTime?: string; // e.g. "60s", "30s walk", "45s"
  execution?: string; // Biomechanical focus and execution guide
  order?: number;
}

export interface ExerciseLog {
  id: string;
  date: string; // YYYY-MM-DD
  exerciseId: string;
  reps: number;
  sets?: number;
  setDetails?: { setNumber: number; reps: number; completed: boolean }[];
}

export interface ScheduleSlot {
  id: string; // UUID
  startTime: string; // "HH:mm" (24-hour e.g. "09:00", "14:15" for precise sorting)
  endTime: string;   // "HH:mm" (24-hour e.g. "10:00", "16:15")
  title: string;     // Focus block title, e.g. "Zero-Phone Morning Launch (1 Hour)"
  deliverable?: string; // Concrete Action & Deliverable, bullet points / description
  dayOfWeek?: number; // -1 for all 7 days (default daily), or 0=Sun, 1=Mon, ..., 6=Sat
  date?: string; // Optional: YYYY-MM-DD for single-day override/plan
  order?: number;
  completedDates?: string[]; // Array of YYYY-MM-DD dates marked done
}

export type CodingPlatform = 'leetcode' | 'codechef' | 'a2oj_striver' | 'others';

export interface CodingLog {
  id: string; // UUID
  date: string; // YYYY-MM-DD
  platform: CodingPlatform;
  count: number; // Number of questions solved (>= 1)
  customPlatform?: string; // Optional platform label when platform === 'others'
  notes?: string; // Optional problem names / topics
  createdAt: string; // ISO string
}

export class DailyTrackerDB extends Dexie {
  dayEntries!: Table<DayEntry, string>;
  tasks!: Table<Task, string>;
  habits!: Table<Habit, string>;
  habitLogs!: Table<HabitLog, string>;
  hourLogs!: Table<HourLog, string>;
  hourCategories!: Table<HourCategory, string>;
  goals!: Table<Goal, string>;
  goalMeasurements!: Table<GoalMeasurement, string>;
  exercises!: Table<Exercise, string>;
  exerciseLogs!: Table<ExerciseLog, string>;
  scheduleSlots!: Table<ScheduleSlot, string>;
  codingLogs!: Table<CodingLog, string>;

  constructor() {
    super('DailyTrackerDB');
    
    // Version 2 schema definition
    this.version(2).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date'
    });

    // Version 3 schema definition (UUIDs, HourLog, Safe Migration)
    this.version(3).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date'
    }).upgrade(async tx => {
      // 1. Migrate HabitLogs to UUIDs
      const oldHabitLogs = await tx.table('habitLogs').toArray();
      await tx.table('habitLogs').clear();
      for (const log of oldHabitLogs) {
        if (log.id.includes('_')) log.id = crypto.randomUUID();
        await tx.table('habitLogs').add(log);
      }

      // 2. Migrate GoalMeasurements to UUIDs
      const oldMeasurements = await tx.table('goalMeasurements').toArray();
      await tx.table('goalMeasurements').clear();
      for (const m of oldMeasurements) {
        if (m.id.includes('_')) m.id = crypto.randomUUID();
        await tx.table('goalMeasurements').add(m);
      }

      // 3. Extract Hours from DayEntry to HourLog
      const dayEntries = await tx.table('dayEntries').toArray();
      for (const entry of dayEntries) {
        if (entry.webDevHours && entry.webDevHours > 0) {
          await tx.table('hourLogs').add({ id: crypto.randomUUID(), date: entry.date, activity: 'WebDev', hours: entry.webDevHours });
          delete entry.webDevHours;
        }
        if (entry.studyHours && entry.studyHours > 0) {
          await tx.table('hourLogs').add({ id: crypto.randomUUID(), date: entry.date, activity: 'Study', hours: entry.studyHours });
          delete entry.studyHours;
        }
        if (entry.dsaHours && entry.dsaHours > 0) {
          await tx.table('hourLogs').add({ id: crypto.randomUUID(), date: entry.date, activity: 'DSA', hours: entry.dsaHours });
          delete entry.dsaHours;
        }
        await tx.table('dayEntries').put(entry);
      }
    });

    // Version 4 schema definition (Add startDate to Habit)
    this.version(4).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date'
    }).upgrade(async tx => {
      const habits = await tx.table('habits').toArray();
      for (const habit of habits) {
        if (!habit.startDate) {
          try {
            const d = new Date(habit.createdAt);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            habit.startDate = `${year}-${month}-${day}`;
          } catch {
            const d = new Date();
            habit.startDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          }
          await tx.table('habits').put(habit);
        }
      }
    });

    // Version 5 schema definition (Fix NaN-NaN-NaN start dates)
    this.version(5).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date'
    }).upgrade(async tx => {
      const habits = await tx.table('habits').toArray();
      for (const habit of habits) {
        if (habit.startDate && habit.startDate.includes('NaN')) {
          habit.startDate = '2024-01-01';
          await tx.table('habits').put(habit);
        }
      }
    });

    // Version 6 schema definition (Dynamic Hour Categories)
    this.version(6).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      hourCategories: 'id, name',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date'
    }).upgrade(async tx => {
      await tx.table('hourCategories').bulkAdd([
        { id: crypto.randomUUID(), name: 'Web Dev', color: 'var(--accent-blue)', createdAt: new Date().toISOString() },
        { id: crypto.randomUUID(), name: 'DSA', color: 'var(--accent-purple)', createdAt: new Date().toISOString() },
        { id: crypto.randomUUID(), name: 'Study', color: 'var(--accent-red)', createdAt: new Date().toISOString() }
      ]);
    });

    // Version 7 schema definition (Exercise Tracking)
    this.version(7).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      hourCategories: 'id, name',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date',
      exercises: 'id, name, archived',
      exerciseLogs: 'id, date, exerciseId'
    });

    // Version 8 schema definition (Habit Frequencies)
    this.version(8).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      hourCategories: 'id, name',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date',
      exercises: 'id, name, archived',
      exerciseLogs: 'id, date, exerciseId'
    }).upgrade(async tx => {
      // Initialize existing habits as 'daily'
      const habits = await tx.table('habits').toArray();
      for (const habit of habits) {
        if (!habit.frequencyType) {
          habit.frequencyType = 'daily';
          habit.specificDays = [];
          await tx.table('habits').put(habit);
        }
      }
    });

    // Version 9 schema definition (Daily Planner & Schedule Slots)
    this.version(9).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      hourCategories: 'id, name',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date',
      exercises: 'id, name, archived',
      exerciseLogs: 'id, date, exerciseId',
      scheduleSlots: 'id, startTime, dayOfWeek, date'
    });

    // Version 10 schema definition (Coding Questions Log)
    this.version(10).stores({
      dayEntries: 'date',
      tasks: 'id, date, completed',
      habits: 'id, archived',
      habitLogs: 'id, date, habitId, status',
      hourLogs: 'id, date, activity',
      hourCategories: 'id, name',
      goals: 'id, category',
      goalMeasurements: 'id, goalId, date',
      exercises: 'id, name, archived',
      exerciseLogs: 'id, date, exerciseId',
      scheduleSlots: 'id, startTime, dayOfWeek, date',
      codingLogs: 'id, date, platform'
    });
  }
}

export const db = new DailyTrackerDB();
