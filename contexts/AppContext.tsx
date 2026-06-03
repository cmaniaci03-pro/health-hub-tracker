import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface ExerciseSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface Exercise {
  id: string;
  name: string;
  sets: ExerciseSet[];
}

export interface WorkoutLog {
  id: string;
  name: string;
  date: string;
  exercises: Exercise[];
  duration: number;
}

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  amount: number;
  unit: string;
}

export interface Meal {
  id: string;
  name: string;
  items: FoodItem[];
}

export interface FoodLog {
  id: string;
  date: string;
  meals: Meal[];
}

export interface ScheduleEvent {
  id: string;
  title: string;
  type: "gym" | "game" | "practice" | "rest" | "other";
  date: string;
  time: string;
  notes: string;
  completed: boolean;
}

export interface RunLog {
  id: string;
  date: string;
  durationMinutes: number;
  distanceKm: number;
  steps: number;
  avgPaceMinPerKm: number;
  notes: string;
}

export interface UserProfile {
  name: string;
  weight: number;       // stored in kg always
  height: number;       // stored in cm always
  unitSystem: "metric" | "imperial";
  goalCalories: number;
  goalProtein: number;
  goalCarbs: number;
  goalFat: number;
  waterGlasses: number;
  goalWaterGlasses: number;
  // Running goals (stored in metric)
  goalWeeklyRuns: number;
  goalWeeklyDistanceKm: number;
  goalWeeklySteps: number;
}

interface AppContextType {
  workoutLogs: WorkoutLog[];
  foodLogs: FoodLog[];
  scheduleEvents: ScheduleEvent[];
  runLogs: RunLog[];
  profile: UserProfile;
  addWorkoutLog: (log: WorkoutLog) => void;
  deleteWorkoutLog: (id: string) => void;
  getTodayFoodLog: () => FoodLog;
  addMealItem: (mealName: string, item: FoodItem) => void;
  removeMealItem: (mealName: string, itemId: string) => void;
  addScheduleEvent: (event: ScheduleEvent) => void;
  updateScheduleEvent: (event: ScheduleEvent) => void;
  deleteScheduleEvent: (id: string) => void;
  toggleEventCompleted: (id: string) => void;
  addRunLog: (log: RunLog) => void;
  deleteRunLog: (id: string) => void;
  updateProfile: (profile: Partial<UserProfile>) => void;
  incrementWater: () => void;
  decrementWater: () => void;
  getTodayStats: () => { calories: number; protein: number; carbs: number; fat: number };
  getWeekRunStats: () => { runs: number; distanceKm: number; steps: number };
}

const defaultProfile: UserProfile = {
  name: "Athlete",
  weight: 75,
  height: 175,
  unitSystem: "metric",
  goalCalories: 2200,
  goalProtein: 165,
  goalCarbs: 250,
  goalFat: 65,
  waterGlasses: 0,
  goalWaterGlasses: 8,
  goalWeeklyRuns: 3,
  goalWeeklyDistanceKm: 15,
  goalWeeklySteps: 70000,
};

const AppContext = createContext<AppContextType | null>(null);

const todayStr = () => new Date().toISOString().split("T")[0];

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>([]);
  const [runLogs, setRunLogs] = useState<RunLog[]>([]);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);

  useEffect(() => {
    (async () => {
      try {
        const [w, f, s, p, r] = await Promise.all([
          AsyncStorage.getItem("workoutLogs"),
          AsyncStorage.getItem("foodLogs"),
          AsyncStorage.getItem("scheduleEvents"),
          AsyncStorage.getItem("profile"),
          AsyncStorage.getItem("runLogs"),
        ]);
        if (w) setWorkoutLogs(JSON.parse(w));
        if (f) setFoodLogs(JSON.parse(f));
        if (s) setScheduleEvents(JSON.parse(s));
        if (p) setProfile({ ...defaultProfile, ...JSON.parse(p) });
        if (r) setRunLogs(JSON.parse(r));
      } catch {}
    })();
  }, []);

  const save = async (key: string, value: unknown) => {
    try { await AsyncStorage.setItem(key, JSON.stringify(value)); } catch {}
  };

  const addWorkoutLog = useCallback((log: WorkoutLog) => {
    setWorkoutLogs(prev => { const next = [log, ...prev]; save("workoutLogs", next); return next; });
  }, []);

  const deleteWorkoutLog = useCallback((id: string) => {
    setWorkoutLogs(prev => { const next = prev.filter(l => l.id !== id); save("workoutLogs", next); return next; });
  }, []);

  const getTodayFoodLog = useCallback((): FoodLog => {
    const today = todayStr();
    return foodLogs.find(l => l.date === today) ?? {
      id: genId(), date: today,
      meals: [
        { id: genId(), name: "Breakfast", items: [] },
        { id: genId(), name: "Lunch", items: [] },
        { id: genId(), name: "Dinner", items: [] },
        { id: genId(), name: "Snacks", items: [] },
      ],
    };
  }, [foodLogs]);

  const addMealItem = useCallback((mealName: string, item: FoodItem) => {
    setFoodLogs(prev => {
      const today = todayStr();
      const existing = prev.find(l => l.date === today);
      let updated: FoodLog;
      if (existing) {
        updated = { ...existing, meals: existing.meals.map(m => m.name === mealName ? { ...m, items: [...m.items, item] } : m) };
        const next = prev.map(l => l.date === today ? updated : l);
        save("foodLogs", next); return next;
      } else {
        updated = {
          id: genId(), date: today,
          meals: [
            { id: genId(), name: "Breakfast", items: mealName === "Breakfast" ? [item] : [] },
            { id: genId(), name: "Lunch", items: mealName === "Lunch" ? [item] : [] },
            { id: genId(), name: "Dinner", items: mealName === "Dinner" ? [item] : [] },
            { id: genId(), name: "Snacks", items: mealName === "Snacks" ? [item] : [] },
          ],
        };
        const next = [...prev, updated]; save("foodLogs", next); return next;
      }
    });
  }, []);

  const removeMealItem = useCallback((mealName: string, itemId: string) => {
    setFoodLogs(prev => {
      const today = todayStr();
      const next = prev.map(l => l.date !== today ? l : {
        ...l, meals: l.meals.map(m => m.name === mealName ? { ...m, items: m.items.filter(i => i.id !== itemId) } : m),
      });
      save("foodLogs", next); return next;
    });
  }, []);

  const addScheduleEvent = useCallback((event: ScheduleEvent) => {
    setScheduleEvents(prev => {
      const next = [...prev, event].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
      save("scheduleEvents", next); return next;
    });
  }, []);

  const updateScheduleEvent = useCallback((event: ScheduleEvent) => {
    setScheduleEvents(prev => { const next = prev.map(e => e.id === event.id ? event : e); save("scheduleEvents", next); return next; });
  }, []);

  const deleteScheduleEvent = useCallback((id: string) => {
    setScheduleEvents(prev => { const next = prev.filter(e => e.id !== id); save("scheduleEvents", next); return next; });
  }, []);

  const toggleEventCompleted = useCallback((id: string) => {
    setScheduleEvents(prev => { const next = prev.map(e => e.id === id ? { ...e, completed: !e.completed } : e); save("scheduleEvents", next); return next; });
  }, []);

  const addRunLog = useCallback((log: RunLog) => {
    setRunLogs(prev => { const next = [log, ...prev]; save("runLogs", next); return next; });
  }, []);

  const deleteRunLog = useCallback((id: string) => {
    setRunLogs(prev => { const next = prev.filter(l => l.id !== id); save("runLogs", next); return next; });
  }, []);

  const updateProfile = useCallback((partial: Partial<UserProfile>) => {
    setProfile(prev => { const next = { ...prev, ...partial }; save("profile", next); return next; });
  }, []);

  const incrementWater = useCallback(() => {
    setProfile(prev => { const next = { ...prev, waterGlasses: Math.min(prev.waterGlasses + 1, 20) }; save("profile", next); return next; });
  }, []);

  const decrementWater = useCallback(() => {
    setProfile(prev => { const next = { ...prev, waterGlasses: Math.max(prev.waterGlasses - 1, 0) }; save("profile", next); return next; });
  }, []);

  const getTodayStats = useCallback(() => {
    const log = foodLogs.find(l => l.date === todayStr());
    if (!log) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    let calories = 0, protein = 0, carbs = 0, fat = 0;
    log.meals.forEach(m => m.items.forEach(i => { calories += i.calories; protein += i.protein; carbs += i.carbs; fat += i.fat; }));
    return { calories, protein, carbs, fat };
  }, [foodLogs]);

  const getWeekRunStats = useCallback(() => {
    const d = new Date(); d.setDate(d.getDate() - 7);
    const weekStart = d.toISOString().split("T")[0];
    const weekRuns = runLogs.filter(r => r.date >= weekStart);
    return {
      runs: weekRuns.length,
      distanceKm: parseFloat(weekRuns.reduce((s, r) => s + r.distanceKm, 0).toFixed(2)),
      steps: weekRuns.reduce((s, r) => s + r.steps, 0),
    };
  }, [runLogs]);

  return (
    <AppContext.Provider value={{
      workoutLogs, foodLogs, scheduleEvents, runLogs, profile,
      addWorkoutLog, deleteWorkoutLog,
      getTodayFoodLog, addMealItem, removeMealItem,
      addScheduleEvent, updateScheduleEvent, deleteScheduleEvent, toggleEventCompleted,
      addRunLog, deleteRunLog,
      updateProfile, incrementWater, decrementWater,
      getTodayStats, getWeekRunStats,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export { genId };
