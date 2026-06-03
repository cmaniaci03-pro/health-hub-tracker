import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AdBanner } from "@/components/AdBanner";
import { InterstitialAdModal, useInterstitialAd } from "@/components/InterstitialAd";
import { Exercise, ExerciseSet, WorkoutLog, genId, useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { confirmDelete } from "@/utils/confirmDelete";

// ─── Preset Plans ────────────────────────────────────────────────────────────

interface PlanExercise {
  name: string;
  sets: number;
  reps: number;
  weight: number;
}

interface WorkoutPlan {
  id: string;
  name: string;
  tag: string;
  tagColor: string;
  description: string;
  duration: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  exercises: PlanExercise[];
}

const WORKOUT_PLANS: WorkoutPlan[] = [
  {
    id: "full-body-a",
    name: "Full Body A",
    tag: "Strength",
    tagColor: "#FF6B35",
    description: "Classic compound movements for total body strength",
    duration: "45–60 min",
    difficulty: "Beginner",
    exercises: [
      { name: "Squat", sets: 3, reps: 8, weight: 60 },
      { name: "Bench Press", sets: 3, reps: 8, weight: 60 },
      { name: "Barbell Row", sets: 3, reps: 8, weight: 50 },
      { name: "Overhead Press", sets: 3, reps: 8, weight: 40 },
      { name: "Deadlift", sets: 1, reps: 5, weight: 80 },
    ],
  },
  {
    id: "push-day",
    name: "Push Day",
    tag: "PPL",
    tagColor: "#FF6B35",
    description: "Chest, shoulders, and triceps — push-focused volume",
    duration: "50–65 min",
    difficulty: "Intermediate",
    exercises: [
      { name: "Bench Press", sets: 4, reps: 8, weight: 80 },
      { name: "Incline Bench", sets: 3, reps: 10, weight: 60 },
      { name: "Overhead Press", sets: 3, reps: 10, weight: 50 },
      { name: "Cable Fly", sets: 3, reps: 12, weight: 15 },
      { name: "Tricep Dips", sets: 3, reps: 12, weight: 0 },
    ],
  },
  {
    id: "pull-day",
    name: "Pull Day",
    tag: "PPL",
    tagColor: "#FF6B35",
    description: "Back and biceps — pulling movements for width and thickness",
    duration: "50–65 min",
    difficulty: "Intermediate",
    exercises: [
      { name: "Deadlift", sets: 3, reps: 5, weight: 100 },
      { name: "Barbell Row", sets: 4, reps: 8, weight: 70 },
      { name: "Pull-ups", sets: 3, reps: 8, weight: 0 },
      { name: "Lat Pulldown", sets: 3, reps: 12, weight: 60 },
      { name: "Dumbbell Curl", sets: 3, reps: 12, weight: 14 },
    ],
  },
  {
    id: "leg-day",
    name: "Leg Day",
    tag: "PPL",
    tagColor: "#FF6B35",
    description: "Quad, hamstring, and glute development",
    duration: "55–70 min",
    difficulty: "Intermediate",
    exercises: [
      { name: "Squat", sets: 4, reps: 6, weight: 100 },
      { name: "Romanian Deadlift", sets: 3, reps: 10, weight: 70 },
      { name: "Leg Press", sets: 3, reps: 12, weight: 120 },
      { name: "Hip Thrust", sets: 3, reps: 12, weight: 80 },
    ],
  },
  {
    id: "upper-body",
    name: "Upper Body",
    tag: "Split",
    tagColor: "#00D68F",
    description: "Full upper body — pairs with a lower body day",
    duration: "55–70 min",
    difficulty: "Intermediate",
    exercises: [
      { name: "Bench Press", sets: 4, reps: 8, weight: 70 },
      { name: "Barbell Row", sets: 4, reps: 8, weight: 65 },
      { name: "Overhead Press", sets: 3, reps: 10, weight: 45 },
      { name: "Pull-ups", sets: 3, reps: 8, weight: 0 },
      { name: "Dumbbell Curl", sets: 2, reps: 12, weight: 12 },
      { name: "Tricep Dips", sets: 2, reps: 12, weight: 0 },
    ],
  },
  {
    id: "lower-body",
    name: "Lower Body",
    tag: "Split",
    tagColor: "#00D68F",
    description: "Legs and glutes — pairs with an upper body day",
    duration: "50–65 min",
    difficulty: "Intermediate",
    exercises: [
      { name: "Squat", sets: 4, reps: 6, weight: 90 },
      { name: "Romanian Deadlift", sets: 3, reps: 10, weight: 65 },
      { name: "Leg Press", sets: 3, reps: 12, weight: 110 },
      { name: "Hip Thrust", sets: 3, reps: 15, weight: 60 },
    ],
  },
  {
    id: "powerlifting",
    name: "Power 5×5",
    tag: "Power",
    tagColor: "#FFB800",
    description: "Heavy compound lifts — 5 sets of 5 reps for raw strength",
    duration: "60–75 min",
    difficulty: "Advanced",
    exercises: [
      { name: "Squat", sets: 5, reps: 5, weight: 100 },
      { name: "Bench Press", sets: 5, reps: 5, weight: 90 },
      { name: "Deadlift", sets: 5, reps: 5, weight: 120 },
      { name: "Overhead Press", sets: 5, reps: 5, weight: 55 },
      { name: "Barbell Row", sets: 5, reps: 5, weight: 75 },
    ],
  },
  {
    id: "hypertrophy",
    name: "Hypertrophy",
    tag: "Volume",
    tagColor: "#4DA6FF",
    description: "High-volume training for maximum muscle growth",
    duration: "65–80 min",
    difficulty: "Advanced",
    exercises: [
      { name: "Incline Bench", sets: 4, reps: 10, weight: 65 },
      { name: "Cable Fly", sets: 4, reps: 12, weight: 12 },
      { name: "Shoulder Press", sets: 4, reps: 12, weight: 40 },
      { name: "Lat Pulldown", sets: 4, reps: 12, weight: 65 },
      { name: "Barbell Row", sets: 4, reps: 10, weight: 65 },
      { name: "Dumbbell Curl", sets: 3, reps: 15, weight: 10 },
      { name: "Tricep Dips", sets: 3, reps: 15, weight: 0 },
    ],
  },
];

const DIFFICULTY_COLOR: Record<string, string> = {
  Beginner: "#00D68F",
  Intermediate: "#FFB800",
  Advanced: "#FF4444",
};

// ─── Preset Exercises ─────────────────────────────────────────────────────────

const PRESET_EXERCISES = [
  "Bench Press", "Squat", "Deadlift", "Overhead Press", "Pull-ups",
  "Barbell Row", "Dumbbell Curl", "Tricep Dips", "Leg Press", "Lat Pulldown",
  "Shoulder Press", "Romanian Deadlift", "Hip Thrust", "Incline Bench", "Cable Fly",
];

// ─── PR helpers ───────────────────────────────────────────────────────────────

function computePRMap(logs: WorkoutLog[]): Record<string, number> {
  const map: Record<string, number> = {};
  logs.forEach(log =>
    log.exercises.forEach(ex =>
      ex.sets.forEach(s => {
        const key = ex.name.toLowerCase();
        if (!map[key] || s.weight > map[key]) map[key] = s.weight;
      })
    )
  );
  return map;
}

// ─── Set Row ──────────────────────────────────────────────────────────────────

function SetRow({ set, onToggle, onUpdate, onDelete, isNewPR, weightUnitLabel = "kg" }: {
  set: ExerciseSet;
  onToggle: () => void;
  onUpdate: (field: "weight" | "reps", val: string) => void;
  onDelete: () => void;
  isNewPR?: boolean;
  weightUnitLabel?: string;
}) {
  const colors = useColors();
  return (
    <View style={[
      styles.setRow,
      { backgroundColor: isNewPR ? "#FFB80020" : set.completed ? colors.primary + "15" : colors.secondary },
      isNewPR && { borderWidth: 1, borderColor: "#FFB80060" },
    ]}>
      <Pressable onPress={onToggle} style={[styles.setCheck, {
        backgroundColor: set.completed ? colors.primary : "transparent",
        borderColor: set.completed ? colors.primary : colors.border,
      }]}>
        {set.completed && <Ionicons name="checkmark" size={14} color="#fff" />}
      </Pressable>
      <TextInput
        style={[styles.setInput, { color: colors.foreground, borderColor: isNewPR ? "#FFB800" : colors.border }]}
        value={String(set.weight)} onChangeText={v => onUpdate("weight", v)}
        keyboardType="numeric" selectTextOnFocus placeholderTextColor={colors.mutedForeground}
      />
      <Text style={[styles.setUnit, { color: colors.mutedForeground }]}>{weightUnitLabel}</Text>
      <Text style={[styles.setX, { color: colors.mutedForeground }]}>×</Text>
      <TextInput
        style={[styles.setInput, { color: colors.foreground, borderColor: colors.border }]}
        value={String(set.reps)} onChangeText={v => onUpdate("reps", v)}
        keyboardType="numeric" selectTextOnFocus placeholderTextColor={colors.mutedForeground}
      />
      <Text style={[styles.setUnit, { color: colors.mutedForeground }]}>reps</Text>
      {isNewPR && (
        <View style={styles.prBadge}>
          <Text style={styles.prBadgeText}>🏆 PR</Text>
        </View>
      )}
      <Pressable onPress={onDelete} style={styles.setDelete}>
        <Ionicons name="trash-outline" size={14} color={colors.destructive} />
      </Pressable>
    </View>
  );
}

// ─── Exercise Card ────────────────────────────────────────────────────────────

function ExerciseCard({ exercise, onChange, onDelete, prMap, weightUnitLabel = "kg" }: {
  exercise: Exercise; onChange: (ex: Exercise) => void; onDelete: () => void;
  prMap: Record<string, number>; weightUnitLabel?: string;
}) {
  const colors = useColors();
  const prevPR = prMap[exercise.name.toLowerCase()] ?? 0;

  const addSet = () => {
    const last = exercise.sets[exercise.sets.length - 1];
    onChange({ ...exercise, sets: [...exercise.sets, { id: genId(), weight: last?.weight ?? 20, reps: last?.reps ?? 10, completed: false }] });
  };
  const updateSet = (setId: string, field: "weight" | "reps", val: string) =>
    onChange({ ...exercise, sets: exercise.sets.map(s => s.id === setId ? { ...s, [field]: parseFloat(val) || 0 } : s) });
  const toggleSet = (setId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChange({ ...exercise, sets: exercise.sets.map(s => s.id === setId ? { ...s, completed: !s.completed } : s) });
  };
  const deleteSet = (setId: string) =>
    onChange({ ...exercise, sets: exercise.sets.filter(s => s.id !== setId) });

  const completedCount = exercise.sets.filter(s => s.completed).length;
  const sessionBest = Math.max(0, ...exercise.sets.map(s => s.weight));
  const isExercisePR = sessionBest > prevPR && sessionBest > 0;

  return (
    <View style={[styles.exerciseCard, { backgroundColor: colors.card, borderColor: isExercisePR ? "#FFB80060" : colors.border }]}>
      <View style={styles.exerciseHeader}>
        <View style={styles.exerciseNameRow}>
          <Text style={[styles.exerciseName, { color: colors.foreground }]}>{exercise.name}</Text>
          {isExercisePR && (
            <View style={[styles.exercisePRBadge, { backgroundColor: "#FFB80022" }]}>
              <Text style={styles.exercisePRText}>🏆 New PR!</Text>
            </View>
          )}
        </View>
        <View style={styles.exerciseHeaderRight}>
          <Text style={[styles.setsCount, { color: colors.mutedForeground }]}>{completedCount}/{exercise.sets.length}</Text>
          <Pressable onPress={onDelete}><Ionicons name="close-circle" size={20} color={colors.mutedForeground} /></Pressable>
        </View>
      </View>
      {prevPR > 0 && <Text style={[styles.prevPR, { color: colors.mutedForeground }]}>Previous best: {prevPR} {weightUnitLabel}</Text>}
      {exercise.sets.map(set => (
        <SetRow key={set.id} set={set}
          isNewPR={set.weight > prevPR && set.weight > 0}
          onToggle={() => toggleSet(set.id)}
          onUpdate={(f, v) => updateSet(set.id, f, v)}
          onDelete={() => deleteSet(set.id)}
          weightUnitLabel={weightUnitLabel}
        />
      ))}
      <Pressable style={[styles.addSetBtn, { borderColor: colors.border }]} onPress={addSet}>
        <Ionicons name="add" size={16} color={colors.primary} />
        <Text style={[styles.addSetText, { color: colors.primary }]}>Add Set</Text>
      </Pressable>
    </View>
  );
}

// ─── Plan Card ────────────────────────────────────────────────────────────────

function PlanCard({ plan, onStart, prMap }: {
  plan: WorkoutPlan; onStart: () => void; prMap: Record<string, number>;
}) {
  const colors = useColors();
  const diffColor = DIFFICULTY_COLOR[plan.difficulty];
  return (
    <Pressable
      style={[styles.planCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onStart}
    >
      <View style={styles.planCardHeader}>
        <View style={[styles.planTag, { backgroundColor: plan.tagColor + "22" }]}>
          <Text style={[styles.planTagText, { color: plan.tagColor }]}>{plan.tag}</Text>
        </View>
        <View style={[styles.planDiff, { backgroundColor: diffColor + "22" }]}>
          <Text style={[styles.planDiffText, { color: diffColor }]}>{plan.difficulty}</Text>
        </View>
      </View>
      <Text style={[styles.planName, { color: colors.foreground }]}>{plan.name}</Text>
      <Text style={[styles.planDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
        {plan.description}
      </Text>
      <View style={styles.planMeta}>
        <View style={styles.planMetaItem}>
          <Ionicons name="time-outline" size={12} color={colors.mutedForeground} />
          <Text style={[styles.planMetaText, { color: colors.mutedForeground }]}>{plan.duration}</Text>
        </View>
        <View style={styles.planMetaItem}>
          <MaterialCommunityIcons name="dumbbell" size={12} color={colors.mutedForeground} />
          <Text style={[styles.planMetaText, { color: colors.mutedForeground }]}>{plan.exercises.length} exercises</Text>
        </View>
      </View>
      <View style={[styles.planStartBtn, { backgroundColor: colors.primary }]}>
        <Text style={styles.planStartText}>Start Workout</Text>
        <Ionicons name="arrow-forward" size={14} color="#fff" />
      </View>
    </Pressable>
  );
}

// ─── Plan Detail Modal ────────────────────────────────────────────────────────

function PlanDetailModal({ plan, visible, onClose, onStart, prMap }: {
  plan: WorkoutPlan | null; visible: boolean; onClose: () => void;
  onStart: (plan: WorkoutPlan) => void; prMap: Record<string, number>;
}) {
  const colors = useColors();
  if (!plan) return null;
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.modal, { backgroundColor: colors.background }]}>
        <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose}><Ionicons name="close" size={24} color={colors.mutedForeground} /></Pressable>
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>{plan.name}</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 100 }}>
          <View style={styles.detailMeta}>
            <View style={[styles.planTag, { backgroundColor: plan.tagColor + "22" }]}>
              <Text style={[styles.planTagText, { color: plan.tagColor }]}>{plan.tag}</Text>
            </View>
            <View style={[styles.planDiff, { backgroundColor: DIFFICULTY_COLOR[plan.difficulty] + "22" }]}>
              <Text style={[styles.planDiffText, { color: DIFFICULTY_COLOR[plan.difficulty] }]}>{plan.difficulty}</Text>
            </View>
            <View style={styles.planMetaItem}>
              <Ionicons name="time-outline" size={13} color={colors.mutedForeground} />
              <Text style={[styles.planMetaText, { color: colors.mutedForeground }]}>{plan.duration}</Text>
            </View>
          </View>
          <Text style={[styles.detailDesc, { color: colors.mutedForeground }]}>{plan.description}</Text>

          <Text style={[styles.detailSectionTitle, { color: colors.foreground }]}>Exercises</Text>
          {plan.exercises.map((ex, i) => {
            const pr = prMap[ex.name.toLowerCase()];
            return (
              <View key={ex.name} style={[styles.detailExRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.detailExNum, { backgroundColor: colors.primary + "22" }]}>
                  <Text style={[styles.detailExNumText, { color: colors.primary }]}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.detailExName, { color: colors.foreground }]}>{ex.name}</Text>
                  <Text style={[styles.detailExSets, { color: colors.mutedForeground }]}>
                    {ex.sets} sets × {ex.reps} reps{ex.weight > 0 ? ` @ ${ex.weight}kg` : ""}
                  </Text>
                </View>
                {pr != null && (
                  <View style={[styles.detailPR, { backgroundColor: "#FFB80022" }]}>
                    <Text style={styles.detailPRText}>🏆 {pr}kg</Text>
                  </View>
                )}
              </View>
            );
          })}

          <Pressable style={[styles.detailStartBtn, { backgroundColor: colors.primary }]} onPress={() => onStart(plan)}>
            <MaterialCommunityIcons name="dumbbell" size={18} color="#fff" />
            <Text style={styles.detailStartText}>Start This Workout</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function GymScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { workoutLogs, addWorkoutLog, deleteWorkoutLog, profile } = useApp();
  const weightUnitLabel = (profile.unitSystem ?? "metric") === "imperial" ? "lbs" : "kg";

  const { visible: adVisible, showAd, handleClose: handleAdClose } = useInterstitialAd();

  const [tab, setTab] = useState<"plans" | "history">("plans");
  const [modalVisible, setModalVisible] = useState(false);
  const [workoutName, setWorkoutName] = useState("My Workout");
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [startTime, setStartTime] = useState(Date.now());
  const [showExercisePicker, setShowExercisePicker] = useState(false);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [showPRs, setShowPRs] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<WorkoutPlan | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const savedPRMap = useMemo(() => computePRMap(workoutLogs), [workoutLogs]);
  const topPRs = useMemo(() =>
    Object.entries(savedPRMap).sort(([, a], [, b]) => b - a).slice(0, 10).map(([name, weight]) => ({ name, weight })),
    [savedPRMap]
  );

  const openBlankWorkout = () => {
    setWorkoutName("My Workout");
    setExercises([]);
    setStartTime(Date.now());
    setModalVisible(true);
  };

  const startPlan = (plan: WorkoutPlan) => {
    setSelectedPlan(null);
    setWorkoutName(plan.name);
    // Build exercises from plan, pre-filling weight from PRs if available (use PR or plan default)
    const exs: Exercise[] = plan.exercises.map(pe => ({
      id: genId(),
      name: pe.name,
      sets: Array.from({ length: pe.sets }, () => ({
        id: genId(),
        weight: savedPRMap[pe.name.toLowerCase()] ?? pe.weight,
        reps: pe.reps,
        completed: false,
      })),
    }));
    setExercises(exs);
    setStartTime(Date.now());
    setModalVisible(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const addExercise = (name: string) => {
    setExercises(prev => [...prev, {
      id: genId(), name,
      sets: [{ id: genId(), weight: savedPRMap[name.toLowerCase()] || 20, reps: 10, completed: false }],
    }]);
    setShowExercisePicker(false);
    setExerciseSearch("");
  };

  const saveWorkout = () => {
    if (exercises.length === 0) { Alert.alert("No exercises", "Add at least one exercise."); return; }
    const duration = Math.round((Date.now() - startTime) / 60000);
    addWorkoutLog({ id: genId(), name: workoutName, date: new Date().toISOString().split("T")[0], exercises, duration: Math.max(duration, 1) });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
    setExercises([]);
    setWorkoutName("My Workout");
    showAd();
  };

  const filtered = PRESET_EXERCISES.filter(e => e.toLowerCase().includes(exerciseSearch.toLowerCase()));

  const renderWorkout = ({ item }: { item: WorkoutLog }) => {
    const logPRMap = computePRMap(workoutLogs.filter(l => l.id !== item.id));
    const hasPR = item.exercises.some(ex => ex.sets.some(s => s.weight > (logPRMap[ex.name.toLowerCase()] ?? 0) && s.weight > 0));
    return (
      <View style={[styles.logCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.logHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.logTitleRow}>
              <Text style={[styles.logName, { color: colors.foreground }]}>{item.name}</Text>
              {hasPR && <Text style={styles.logPRBadge}>🏆</Text>}
            </View>
            <Text style={[styles.logMeta, { color: colors.mutedForeground }]}>{item.date} · {item.duration} min</Text>
          </View>
          <Pressable onPress={() => confirmDelete("Delete workout?", "This cannot be undone.", () => deleteWorkoutLog(item.id))}>
            <Ionicons name="trash-outline" size={18} color={colors.mutedForeground} />
          </Pressable>
        </View>
        {item.exercises.map(ex => {
          const prevBest = logPRMap[ex.name.toLowerCase()] ?? 0;
          const exBest = Math.max(0, ...ex.sets.map(s => s.weight));
          const isExPR = exBest > prevBest && exBest > 0;
          return (
            <View key={ex.id} style={[styles.exRow, { borderTopColor: colors.border }]}>
              <View style={styles.exLeft}>
                <Text style={[styles.exName, { color: colors.foreground }]}>{ex.name}</Text>
                {isExPR && <Text style={styles.exPRTag}>PR</Text>}
              </View>
              <Text style={[styles.exSets, { color: colors.mutedForeground }]}>{ex.sets.length} sets · {exBest}kg</Text>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Gym Tracker</Text>
        <View style={styles.headerBtns}>
          {topPRs.length > 0 && (
            <Pressable style={[styles.prBtn, { backgroundColor: "#FFB80022", borderColor: "#FFB80044" }]} onPress={() => setShowPRs(true)}>
              <Text style={styles.prBtnText}>🏆 PRs</Text>
            </Pressable>
          )}
          <Pressable style={[styles.startBtn, { backgroundColor: colors.primary }]} onPress={openBlankWorkout}>
            <MaterialCommunityIcons name="dumbbell" size={18} color="#fff" />
            <Text style={styles.startBtnText}>Start</Text>
          </Pressable>
        </View>
      </View>

      {/* Tab Switcher */}
      <View style={[styles.tabSwitcher, { backgroundColor: colors.secondary, borderColor: colors.border, marginHorizontal: 16 }]}>
        {(["plans", "history"] as const).map(t => (
          <Pressable key={t} style={[styles.tabBtn, tab === t && { backgroundColor: colors.card }]} onPress={() => setTab(t)}>
            <Text style={[styles.tabBtnText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t === "plans" ? "📋  Plans" : "🕐  History"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Plans Tab */}
      {tab === "plans" && (
        <FlatList
          data={WORKOUT_PLANS}
          keyExtractor={p => p.id}
          numColumns={1}
          contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === "web" ? 120 : 100, gap: 12 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={<AdBanner />}
          renderItem={({ item, index }) => (
            <>
              <PlanCard
                plan={item}
                prMap={savedPRMap}
                onStart={() => setSelectedPlan(item)}
              />
              {index === 3 && <AdBanner />}
            </>
          )}
        />
      )}

      {/* History Tab */}
      {tab === "history" && (
        workoutLogs.length === 0 ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="dumbbell" size={48} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No workouts logged yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
              Pick a plan above or tap Start to log a session
            </Text>
            <Pressable style={[styles.emptyBtn, { backgroundColor: colors.primary }]} onPress={() => setTab("plans")}>
              <Text style={styles.emptyBtnText}>Browse Plans</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={workoutLogs}
            keyExtractor={i => i.id}
            renderItem={renderWorkout}
            contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === "web" ? 120 : 100, gap: 12 }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}

      {/* Plan Detail Modal */}
      <PlanDetailModal
        plan={selectedPlan}
        visible={!!selectedPlan}
        onClose={() => setSelectedPlan(null)}
        onStart={startPlan}
        prMap={savedPRMap}
      />

      {/* Personal Records Modal */}
      <Modal visible={showPRs} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setShowPRs(false)}><Ionicons name="close" size={24} color={colors.mutedForeground} /></Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>🏆 Personal Records</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
            <Text style={[styles.prSubheader, { color: colors.mutedForeground }]}>Best weight ever lifted per exercise</Text>
            {topPRs.map(({ name, weight }, idx) => (
              <View key={name} style={[styles.prRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.prRankBadge, { backgroundColor: idx === 0 ? "#FFB800" : idx === 1 ? "#C0C0C0" : idx === 2 ? "#CD7F32" : colors.secondary }]}>
                  <Text style={[styles.prRank, { color: idx < 3 ? "#fff" : colors.mutedForeground }]}>{idx + 1}</Text>
                </View>
                <Text style={[styles.prExName, { color: colors.foreground }]}>{name.charAt(0).toUpperCase() + name.slice(1)}</Text>
                <Text style={[styles.prWeight, { color: "#FFB800" }]}>{weight}kg</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>

      {/* Workout Logger Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setModalVisible(false)}>
              <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
            <TextInput
              style={[styles.modalTitleInput, { color: colors.foreground }]}
              value={workoutName} onChangeText={setWorkoutName} selectTextOnFocus
            />
            <Pressable onPress={saveWorkout}>
              <Text style={[styles.modalSave, { color: colors.primary }]}>Save</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
            {exercises.map(ex => (
              <ExerciseCard key={ex.id} exercise={ex} prMap={savedPRMap}
                onChange={updated => setExercises(prev => prev.map(e => e.id === ex.id ? updated : e))}
                onDelete={() => setExercises(prev => prev.filter(e => e.id !== ex.id))}
                weightUnitLabel={weightUnitLabel}
              />
            ))}
            <Pressable style={[styles.addExBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]} onPress={() => setShowExercisePicker(true)}>
              <Ionicons name="add-circle" size={20} color={colors.primary} />
              <Text style={[styles.addExText, { color: colors.primary }]}>Add Exercise</Text>
            </Pressable>
          </ScrollView>
        </View>

        {showExercisePicker && (
          <View style={[styles.picker, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              style={[styles.pickerSearch, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Search exercises..." placeholderTextColor={colors.mutedForeground}
              value={exerciseSearch} onChangeText={setExerciseSearch} autoFocus
            />
            <FlatList
              data={filtered} keyExtractor={i => i} keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 260 }}
              renderItem={({ item }) => {
                const pr = savedPRMap[item.toLowerCase()];
                return (
                  <Pressable style={[styles.pickerItem, { borderBottomColor: colors.border }]} onPress={() => addExercise(item)}>
                    <View>
                      <Text style={[styles.pickerItemText, { color: colors.foreground }]}>{item}</Text>
                      {pr && <Text style={[styles.pickerItemPR, { color: "#FFB800" }]}>Best: {pr}kg</Text>}
                    </View>
                    <Ionicons name="add" size={18} color={colors.primary} />
                  </Pressable>
                );
              }}
            />
            <Pressable style={[styles.pickerCustom, { borderTopColor: colors.border }]} onPress={() => { if (exerciseSearch.trim()) addExercise(exerciseSearch.trim()); }}>
              <Text style={[styles.pickerCustomText, { color: colors.primary }]}>+ Custom: "{exerciseSearch}"</Text>
            </Pressable>
            <Pressable onPress={() => { setShowExercisePicker(false); setExerciseSearch(""); }}>
              <Text style={[styles.pickerClose, { color: colors.mutedForeground }]}>Close</Text>
            </Pressable>
          </View>
        )}
      </Modal>

      <InterstitialAdModal visible={adVisible} onClose={handleAdClose} />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  headerBtns: { flexDirection: "row", gap: 8, alignItems: "center" },
  prBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  prBtnText: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#FFB800" },
  startBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22 },
  startBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  tabSwitcher: { flexDirection: "row", borderRadius: 12, padding: 4, borderWidth: 1, marginBottom: 8 },
  tabBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 8, borderRadius: 9 },
  tabBtnText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  // Plan Card
  planCard: { borderRadius: 16, padding: 16, borderWidth: 1 },
  planCardHeader: { flexDirection: "row", gap: 8, marginBottom: 10 },
  planTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  planTagText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  planDiff: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  planDiffText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  planName: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 4 },
  planDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18, marginBottom: 10 },
  planMeta: { flexDirection: "row", gap: 14, marginBottom: 14 },
  planMetaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  planMetaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  planStartBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: 12 },
  planStartText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  // Plan Detail
  detailMeta: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  detailDesc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  detailSectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  detailExRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 12, borderWidth: 1 },
  detailExNum: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  detailExNumText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  detailExName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  detailExSets: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  detailPR: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  detailPRText: { fontSize: 11, fontFamily: "Inter_700Bold", color: "#FFB800" },
  detailStartBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16, borderRadius: 14, marginTop: 8 },
  detailStartText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  // History
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 40 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 22 },
  emptyBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  logCard: { borderRadius: 16, padding: 14, borderWidth: 1 },
  logHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  logTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  logName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  logPRBadge: { fontSize: 15 },
  logMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  exRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6, borderTopWidth: 1 },
  exLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  exName: { fontSize: 13, fontFamily: "Inter_500Medium" },
  exPRTag: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#FFB800", backgroundColor: "#FFB80020", paddingHorizontal: 5, paddingVertical: 1, borderRadius: 5 },
  exSets: { fontSize: 12, fontFamily: "Inter_400Regular" },
  // PR Modal
  prSubheader: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 4 },
  prRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1 },
  prRankBadge: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  prRank: { fontSize: 13, fontFamily: "Inter_700Bold" },
  prExName: { flex: 1, fontSize: 15, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  prWeight: { fontSize: 18, fontFamily: "Inter_700Bold" },
  // Workout Modal
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, paddingTop: 20, borderBottomWidth: 1 },
  modalCancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modalTitleInput: { fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center", flex: 1 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center", flex: 1 },
  modalSave: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  modalContent: { padding: 16, gap: 12, paddingBottom: 80 },
  exerciseCard: { borderRadius: 14, padding: 14, borderWidth: 1, gap: 8 },
  exerciseHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  exerciseNameRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  exerciseName: { fontSize: 15, fontFamily: "Inter_700Bold" },
  exercisePRBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  exercisePRText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#FFB800" },
  exerciseHeaderRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  setsCount: { fontSize: 13, fontFamily: "Inter_400Regular" },
  prevPR: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: -4 },
  setRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10 },
  setCheck: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  setInput: { width: 50, height: 32, borderWidth: 1, borderRadius: 8, textAlign: "center", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  setUnit: { fontSize: 11, fontFamily: "Inter_400Regular", width: 18 },
  setX: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  prBadge: { backgroundColor: "#FFB80030", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  prBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#FFB800" },
  setDelete: { marginLeft: "auto" as any },
  addSetBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderStyle: "dashed" as any },
  addSetText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  addExBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1 },
  addExText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  picker: { position: "absolute", bottom: 0, left: 0, right: 0, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, padding: 16, paddingBottom: 30 },
  pickerSearch: { borderRadius: 10, padding: 10, fontSize: 14, fontFamily: "Inter_400Regular", borderWidth: 1, marginBottom: 10 },
  pickerItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1 },
  pickerItemText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  pickerItemPR: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  pickerCustom: { paddingVertical: 12, borderTopWidth: 1 },
  pickerCustomText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  pickerClose: { textAlign: "center", paddingVertical: 10, fontSize: 14, fontFamily: "Inter_400Regular" },
});
