import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { Defs, LinearGradient, Rect, Stop, Svg } from "react-native-svg";

import { AdBanner } from "@/components/AdBanner";
import { InterstitialAdModal, useInterstitialAd } from "@/components/InterstitialAd";
import { RunLog, genId, useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { confirmDelete } from "@/utils/confirmDelete";
import {
  distanceUnit,
  fmtDistance,
  fmtDistanceShort,
  fmtPace as fmtPaceUnit,
  inputToKm,
  type UnitSystem,
} from "@/utils/units";

const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function pad(n: number) { return String(Math.floor(n)).padStart(2, "0"); }
function fmtTime(secs: number) { return `${pad(secs / 3600)}:${pad((secs % 3600) / 60)}:${pad(secs % 60)}`; }
function fmtPace(minPerKm: number) {
  if (!isFinite(minPerKm) || minPerKm === 0) return "--:--";
  const m = Math.floor(minPerKm); const s = Math.round((minPerKm - m) * 60);
  return `${m}:${pad(s)}`;
}

function GoalRing({ value, goal, color, label, sublabel }: {
  value: number; goal: number; color: string; label: string; sublabel: string;
}) {
  const colors = useColors();
  const pct = Math.min(value / Math.max(goal, 1), 1);
  const SIZE = 86; const STROKE = 8; const R = (SIZE - STROKE) / 2;
  const CIRC = 2 * Math.PI * R;
  const dash = pct * CIRC;
  return (
    <View style={styles.ringWrap}>
      <Svg width={SIZE} height={SIZE} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Defs>
          <LinearGradient id={`rg-${label}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color} stopOpacity="1" />
            <Stop offset="1" stopColor={color} stopOpacity="0.5" />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={SIZE} height={SIZE} fill="transparent" />
        {/* track */}
        <circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.border} strokeWidth={STROKE} fill="none" />
        {/* fill */}
        {pct > 0 && (
          <circle
            cx={SIZE / 2} cy={SIZE / 2} r={R}
            stroke={color} strokeWidth={STROKE} fill="none"
            strokeDasharray={`${dash} ${CIRC}`}
            strokeLinecap="round"
          />
        )}
      </Svg>
      <View style={[styles.ringCenter, { width: SIZE, height: SIZE }]}>
        <Text style={[styles.ringVal, { color: colors.foreground }]}>{label}</Text>
        <Text style={[styles.ringSubLabel, { color: colors.mutedForeground }]}>{sublabel}</Text>
      </View>
    </View>
  );
}

function WeeklyBarChart({ data, color }: { data: { label: string; value: number; isToday: boolean }[]; color: string }) {
  const colors = useColors();
  const W = 300; const H = 70; const BAR_GAP = 5;
  const BAR_COUNT = data.length;
  const BAR_W = (W - BAR_GAP * (BAR_COUNT + 1)) / BAR_COUNT;
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <Svg width={W} height={H + 18}>
      {data.map((d, i) => {
        const x = BAR_GAP + i * (BAR_W + BAR_GAP);
        const barH = d.value === 0 ? 4 : Math.max(4, (d.value / max) * H);
        const barY = H - barH;
        return (
          <React.Fragment key={d.label + i}>
            <Rect x={x} y={barY} width={BAR_W} height={barH} rx={4} ry={4}
              fill={d.isToday ? color : d.value > 0 ? color + "80" : colors.border} />
            <circle cx={x + BAR_W / 2} cy={H + 12} r={3}
              fill={d.isToday ? colors.foreground : colors.mutedForeground} />
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

export default function RunScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { runLogs, addRunLog, deleteRunLog, profile, updateProfile } = useApp();
  const sys: UnitSystem = profile.unitSystem ?? "metric";

  const { visible: adVisible, showAd, handleClose: handleAdClose } = useInterstitialAd();

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [manualModal, setManualModal] = useState(false);
  const [goalModal, setGoalModal] = useState(false);

  // Manual log form
  const [mDist, setMDist] = useState("");
  const [mDur, setMDur] = useState("");
  const [mSteps, setMSteps] = useState("");
  const [mNotes, setMNotes] = useState("");

  // Goals form
  const [gRuns, setGRuns] = useState(String(profile.goalWeeklyRuns));
  const [gDist, setGDist] = useState(String(profile.goalWeeklyDistanceKm));
  const [gSteps, setGSteps] = useState(String(profile.goalWeeklySteps));

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [timerRunning]);

  const stopTimer = () => {
    setTimerRunning(false);
    if (elapsed < 10) { setElapsed(0); return; }
    Alert.prompt
      ? Alert.prompt("Distance (km)", "How far did you run?", (val) => {
          const km = parseFloat(val ?? "0") || 0;
          saveTimedRun(km);
        }, "plain-text", "", "decimal-pad")
      : setManualModal(true);
  };

  const saveTimedRun = (km: number) => {
    const mins = elapsed / 60;
    const steps = Math.round(km * 1312);
    const pace = km > 0 ? mins / km : 0;
    addRunLog({
      id: genId(),
      date: new Date().toISOString().split("T")[0],
      durationMinutes: parseFloat(mins.toFixed(2)),
      distanceKm: km,
      steps,
      avgPaceMinPerKm: parseFloat(pace.toFixed(2)),
      notes: "",
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setElapsed(0);
    showAd();
  };

  const saveManualRun = () => {
    const distInput = parseFloat(mDist) || 0;
    const km = inputToKm(distInput, sys);
    const mins = parseFloat(mDur) || 0;
    const steps = parseInt(mSteps) || Math.round(km * 1312);
    const pace = km > 0 && mins > 0 ? mins / km : 0;
    if (distInput === 0 && mins === 0) { Alert.alert("Enter distance or duration"); return; }
    addRunLog({
      id: genId(),
      date: new Date().toISOString().split("T")[0],
      durationMinutes: mins,
      distanceKm: km,
      steps,
      avgPaceMinPerKm: parseFloat(pace.toFixed(2)),
      notes: mNotes.trim(),
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setMDist(""); setMDur(""); setMSteps(""); setMNotes("");
    setManualModal(false);
    showAd();
  };

  const saveGoals = () => {
    updateProfile({
      goalWeeklyRuns: parseInt(gRuns) || 3,
      goalWeeklyDistanceKm: parseFloat(gDist) || 15,
      goalWeeklySteps: parseInt(gSteps) || 70000,
    });
    setGoalModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  // Weekly stats
  const { weekRuns, weekDist, weekSteps, weekData, distData, stepData } = useMemo(() => {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    const days: { date: string; label: string; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      days.push({ date: d.toISOString().split("T")[0], label: i === 0 ? "T" : DAY_LABELS[d.getDay()], isToday: i === 0 });
    }
    const startDate = days[0].date;
    const weekRunsArr = runLogs.filter(r => r.date >= startDate);

    const weekRunCount = weekRunsArr.length;
    const weekDistTotal = parseFloat(weekRunsArr.reduce((s, r) => s + r.distanceKm, 0).toFixed(2));
    const weekStepsTotal = weekRunsArr.reduce((s, r) => s + r.steps, 0);

    const runsPerDay = days.map(d => ({
      label: d.label, isToday: d.isToday,
      value: weekRunsArr.filter(r => r.date === d.date).length,
    }));
    const distPerDay = days.map(d => ({
      label: d.label, isToday: d.isToday,
      value: weekRunsArr.filter(r => r.date === d.date).reduce((s, r) => s + r.distanceKm, 0),
    }));
    const stepsPerDay = days.map(d => ({
      label: d.label, isToday: d.isToday,
      value: weekRunsArr.filter(r => r.date === d.date).reduce((s, r) => s + r.steps, 0),
    }));

    return { weekRuns: weekRunCount, weekDist: weekDistTotal, weekSteps: weekStepsTotal, weekData: runsPerDay, distData: distPerDay, stepData: stepsPerDay };
  }, [runLogs]);

  const allTimeBestPace = useMemo(() => {
    const paced = runLogs.filter(r => r.avgPaceMinPerKm > 0);
    if (paced.length === 0) return 0;
    return Math.min(...paced.map(r => r.avgPaceMinPerKm));
  }, [runLogs]);

  const allTimeDist = useMemo(() => runLogs.reduce((s, r) => s + r.distanceKm, 0), [runLogs]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 120 : 100 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.foreground }]}>Running</Text>
          <View style={styles.headerBtns}>
            <Pressable style={[styles.headerBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]} onPress={() => { setGRuns(String(profile.goalWeeklyRuns)); setGDist(String(profile.goalWeeklyDistanceKm)); setGSteps(String(profile.goalWeeklySteps)); setGoalModal(true); }}>
              <Ionicons name="flag-outline" size={16} color={colors.mutedForeground} />
              <Text style={[styles.headerBtnText, { color: colors.mutedForeground }]}>Goals</Text>
            </Pressable>
            <Pressable style={[styles.headerBtn, { backgroundColor: "#4DA6FF22", borderColor: "#4DA6FF44" }]} onPress={() => setManualModal(true)}>
              <Ionicons name="add" size={16} color="#4DA6FF" />
              <Text style={[styles.headerBtnText, { color: "#4DA6FF" }]}>Log Run</Text>
            </Pressable>
          </View>
        </View>

        {/* Timer Card */}
        <View style={[styles.timerCard, { backgroundColor: colors.card, borderColor: timerRunning ? "#00D68F60" : colors.border }]}>
          <Text style={[styles.timerLabel, { color: colors.mutedForeground }]}>
            {timerRunning ? "Timer running…" : "Run Timer"}
          </Text>
          <Text style={[styles.timerDisplay, { color: timerRunning ? colors.accent : colors.foreground }]}>
            {fmtTime(elapsed)}
          </Text>
          <View style={styles.timerBtns}>
            {!timerRunning ? (
              <Pressable style={[styles.timerStartBtn, { backgroundColor: colors.accent }]} onPress={() => { setTimerRunning(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}>
                <Ionicons name="play" size={22} color="#fff" />
                <Text style={styles.timerBtnText}>{elapsed > 0 ? "Resume" : "Start Run"}</Text>
              </Pressable>
            ) : (
              <Pressable style={[styles.timerStartBtn, { backgroundColor: colors.destructive }]} onPress={() => { stopTimer(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); }}>
                <Ionicons name="stop" size={22} color="#fff" />
                <Text style={styles.timerBtnText}>Finish Run</Text>
              </Pressable>
            )}
            {elapsed > 0 && !timerRunning && (
              <Pressable style={[styles.timerResetBtn, { borderColor: colors.border }]} onPress={() => setElapsed(0)}>
                <Ionicons name="refresh" size={16} color={colors.mutedForeground} />
              </Pressable>
            )}
          </View>
        </View>

        <AdBanner />

        {/* Weekly Goal Rings */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="trophy-outline" size={17} color="#FFB800" />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Weekly Goals</Text>
          </View>
          <View style={styles.ringsRow}>
            <GoalRing value={weekRuns} goal={profile.goalWeeklyRuns} color={colors.primary}
              label={`${weekRuns}/${profile.goalWeeklyRuns}`} sublabel="runs" />
            <GoalRing
              value={sys === "imperial" ? weekDist * 0.621371 : weekDist}
              goal={sys === "imperial" ? profile.goalWeeklyDistanceKm * 0.621371 : profile.goalWeeklyDistanceKm}
              color={colors.accent}
              label={fmtDistanceShort(weekDist, sys)}
              sublabel={distanceUnit(sys)} />
            <GoalRing value={weekSteps} goal={profile.goalWeeklySteps} color="#FFB800"
              label={weekSteps >= 1000 ? `${(weekSteps / 1000).toFixed(1)}k` : String(weekSteps)}
              sublabel="steps" />
          </View>
        </View>

        {/* Weekly Distance Chart */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="bar-chart-outline" size={17} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Distance This Week</Text>
          </View>
          <View style={styles.chartRow}>
            <WeeklyBarChart data={distData} color={colors.accent} />
            <View style={styles.chartLegend}>
              {distData.map((d, i) => (
                <View key={i} style={styles.chartLegendItem}>
                  <Text style={[styles.chartLegendLabel, { color: d.isToday ? colors.foreground : colors.mutedForeground, fontFamily: d.isToday ? "Inter_700Bold" : "Inter_400Regular" }]}>{d.label}</Text>
                  <Text style={[styles.chartLegendVal, { color: d.value > 0 ? colors.accent : colors.mutedForeground }]}>
                    {d.value > 0 ? fmtDistanceShort(d.value, sys) : "–"}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* All-time Stats */}
        <View style={[styles.statsRow, { marginHorizontal: 16 }]}>
          {[
            { label: "Total Runs", value: String(runLogs.length), color: colors.primary },
            { label: `Total ${distanceUnit(sys)}`, value: fmtDistanceShort(allTimeDist, sys), color: colors.accent },
            { label: "Best pace", value: allTimeBestPace > 0 ? fmtPaceUnit(allTimeBestPace, sys) : "--", color: "#FFB800" },
          ].map(s => (
            <View key={s.label} style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.statBoxVal, { color: s.color }]}>{s.value}</Text>
              <Text style={[styles.statBoxLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Run History */}
        {runLogs.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="time-outline" size={17} color={colors.mutedForeground} />
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Runs</Text>
            </View>
            {runLogs.slice(0, 10).map(run => (
              <View key={run.id} style={[styles.runRow, { borderTopColor: colors.border }]}>
                <View style={[styles.runIconWrap, { backgroundColor: colors.accent + "22" }]}>
                  <Ionicons name="walk" size={18} color={colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.runDate, { color: colors.foreground }]}>{run.date}</Text>
                  <Text style={[styles.runMeta, { color: colors.mutedForeground }]}>
                    {run.distanceKm > 0 ? `${fmtDistance(run.distanceKm, sys)}  ·  ` : ""}
                    {run.durationMinutes > 0 ? `${Math.round(run.durationMinutes)} min  ·  ` : ""}
                    {run.steps > 0 ? `${run.steps.toLocaleString()} steps` : ""}
                  </Text>
                  {run.avgPaceMinPerKm > 0 && (
                    <Text style={[styles.runPace, { color: colors.accent }]}>{fmtPaceUnit(run.avgPaceMinPerKm, sys)}</Text>
                  )}
                  {run.notes ? <Text style={[styles.runNotes, { color: colors.mutedForeground }]}>{run.notes}</Text> : null}
                </View>
                <Pressable onPress={() => confirmDelete("Delete run?", "This cannot be undone.", () => deleteRunLog(run.id))}>
                  <Ionicons name="trash-outline" size={16} color={colors.mutedForeground} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {runLogs.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="walk-outline" size={48} color={colors.border} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No runs logged yet</Text>
            <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>Start the timer or tap Log Run to add one</Text>
          </View>
        )}
      </ScrollView>

      {/* Manual Log Modal */}
      <Modal visible={manualModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setManualModal(false)}><Ionicons name="close" size={24} color={colors.mutedForeground} /></Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Log a Run</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={styles.modalForm} keyboardShouldPersistTaps="handled">
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Distance ({distanceUnit(sys)})</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={mDist} onChangeText={setMDist} keyboardType="decimal-pad" placeholder={sys === "imperial" ? "e.g. 3.2" : "e.g. 5.2"} placeholderTextColor={colors.mutedForeground} />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Duration (minutes)</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={mDur} onChangeText={setMDur} keyboardType="decimal-pad" placeholder="e.g. 28" placeholderTextColor={colors.mutedForeground} />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Steps (optional — estimated if blank)</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={mSteps} onChangeText={setMSteps} keyboardType="number-pad" placeholder="e.g. 6800" placeholderTextColor={colors.mutedForeground} />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Notes (optional)</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border, minHeight: 60 }]} value={mNotes} onChangeText={setMNotes} placeholder="Morning run, felt great…" placeholderTextColor={colors.mutedForeground} multiline />
            <Pressable style={[styles.saveBtn, { backgroundColor: "#4DA6FF" }]} onPress={saveManualRun}>
              <Ionicons name="checkmark" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save Run</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* Goals Modal */}
      <Modal visible={goalModal} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setGoalModal(false)}><Ionicons name="close" size={24} color={colors.mutedForeground} /></Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Weekly Running Goals</Text>
            <View style={{ width: 24 }} />
          </View>
          <ScrollView contentContainerStyle={styles.modalForm} keyboardShouldPersistTaps="handled">
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Runs per week</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={gRuns} onChangeText={setGRuns} keyboardType="number-pad" />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Distance per week ({distanceUnit(sys)})</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={gDist} onChangeText={setGDist} keyboardType="decimal-pad" />
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>Steps per week</Text>
            <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={gSteps} onChangeText={setGSteps} keyboardType="number-pad" />
            <Pressable style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={saveGoals}>
              <Ionicons name="checkmark" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save Goals</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      <InterstitialAdModal visible={adVisible} onClose={handleAdClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, marginBottom: 16 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  headerBtns: { flexDirection: "row", gap: 8 },
  headerBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  headerBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  timerCard: { marginHorizontal: 16, borderRadius: 20, padding: 24, borderWidth: 1.5, alignItems: "center", gap: 10, marginBottom: 14 },
  timerLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  timerDisplay: { fontSize: 56, fontFamily: "Inter_700Bold", letterSpacing: -2 },
  timerBtns: { flexDirection: "row", gap: 10, marginTop: 4 },
  timerStartBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 40 },
  timerBtnText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  timerResetBtn: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  section: { marginHorizontal: 16, borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 14 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  ringsRow: { flexDirection: "row", justifyContent: "space-around" },
  ringWrap: { alignItems: "center", position: "relative" },
  ringCenter: { position: "absolute", top: 0, left: 0, alignItems: "center", justifyContent: "center" },
  ringVal: { fontSize: 13, fontFamily: "Inter_700Bold" },
  ringSubLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  chartRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  chartLegend: { gap: 3 },
  chartLegendItem: { flexDirection: "row", gap: 6, alignItems: "center" },
  chartLegendLabel: { fontSize: 10, width: 16 },
  chartLegendVal: { fontSize: 10, fontFamily: "Inter_600SemiBold", width: 28 },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  statBox: { flex: 1, borderRadius: 14, padding: 12, borderWidth: 1, alignItems: "center", gap: 4 },
  statBoxVal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  statBoxLabel: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  runRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 12, borderTopWidth: 1 },
  runIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  runDate: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  runMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  runPace: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  runNotes: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2, fontStyle: "italic" },
  empty: { alignItems: "center", paddingTop: 40, gap: 10 },
  emptyText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", paddingHorizontal: 40 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, paddingTop: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  modalForm: { padding: 16, gap: 8, paddingBottom: 80 },
  inputLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  input: { borderRadius: 12, padding: 13, fontSize: 15, fontFamily: "Inter_400Regular", borderWidth: 1 },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, marginTop: 12 },
  saveBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
});
