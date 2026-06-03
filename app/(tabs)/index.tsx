import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Defs, Line, LinearGradient, Rect, Stop, Svg, Text as SvgText } from "react-native-svg";

import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";

function MacroBar({ label, value, goal, color }: { label: string; value: number; goal: number; color: string }) {
  const colors = useColors();
  const pct = Math.min(value / Math.max(goal, 1), 1);
  return (
    <View style={styles.macroBarContainer}>
      <View style={styles.macroBarHeader}>
        <Text style={[styles.macroLabel, { color: colors.mutedForeground }]}>{label}</Text>
        <Text style={[styles.macroValue, { color: colors.foreground }]}>
          {Math.round(value)}<Text style={{ color: colors.mutedForeground }}>/{goal}g</Text>
        </Text>
      </View>
      <View style={[styles.macroTrack, { backgroundColor: colors.border }]}>
        <View style={[styles.macroFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function StatCard({ icon, value, label, color }: { icon: React.ReactNode; value: string; label: string; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.statIconWrap, { backgroundColor: color + "22" }]}>{icon}</View>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

function WeeklyCalorieChart({
  weekData,
  goal,
}: {
  weekData: { date: string; label: string; calories: number; isToday: boolean }[];
  goal: number;
}) {
  const colors = useColors();

  const CHART_W = 320;
  const CHART_H = 130;
  const BAR_AREA_H = 100;
  const LABEL_H = 24;
  const BAR_GAP = 6;
  const BAR_COUNT = weekData.length;
  const BAR_W = (CHART_W - BAR_GAP * (BAR_COUNT + 1)) / BAR_COUNT;

  const maxCal = Math.max(goal * 1.2, ...weekData.map(d => d.calories), 1);
  const goalY = BAR_AREA_H - (goal / maxCal) * BAR_AREA_H;

  return (
    <View style={styles.chartWrap}>
      <Svg width={CHART_W} height={CHART_H}>
        <Defs>
          <LinearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.primary} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.primary} stopOpacity="0.4" />
          </LinearGradient>
          <LinearGradient id="barGradOver" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.destructive} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.destructive} stopOpacity="0.4" />
          </LinearGradient>
          <LinearGradient id="barGradEmpty" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.border} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.border} stopOpacity="0.5" />
          </LinearGradient>
          <LinearGradient id="barGradToday" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.accent} stopOpacity="1" />
            <Stop offset="1" stopColor={colors.accent} stopOpacity="0.4" />
          </LinearGradient>
        </Defs>

        {/* Horizontal grid lines */}
        {[0.25, 0.5, 0.75, 1].map(frac => {
          const y = BAR_AREA_H - frac * BAR_AREA_H;
          return (
            <Line
              key={frac}
              x1={0} y1={y} x2={CHART_W} y2={y}
              stroke={colors.border} strokeWidth={1} strokeDasharray="3,4"
            />
          );
        })}

        {/* Goal line */}
        <Line
          x1={0} y1={goalY} x2={CHART_W} y2={goalY}
          stroke={colors.primary} strokeWidth={1.5} strokeDasharray="5,4" strokeOpacity={0.7}
        />
        <SvgText
          x={CHART_W - 2} y={goalY - 4}
          fontSize={9} fill={colors.primary} textAnchor="end" fontWeight="600"
        >
          goal
        </SvgText>

        {/* Bars */}
        {weekData.map((day, i) => {
          const x = BAR_GAP + i * (BAR_W + BAR_GAP);
          const isEmpty = day.calories === 0;
          const isOver = day.calories > goal;
          const barH = isEmpty
            ? 6
            : Math.max(6, (day.calories / maxCal) * BAR_AREA_H);
          const barY = BAR_AREA_H - barH;

          let gradId = "url(#barGrad)";
          if (isEmpty) gradId = "url(#barGradEmpty)";
          else if (day.isToday) gradId = "url(#barGradToday)";
          else if (isOver) gradId = "url(#barGradOver)";

          return (
            <React.Fragment key={day.date}>
              <Rect
                x={x} y={barY} width={BAR_W} height={barH}
                rx={5} ry={5} fill={gradId}
              />
              {day.isToday && (
                <Rect
                  x={x} y={barY - 3} width={BAR_W} height={3}
                  rx={2} ry={2} fill={colors.accent}
                />
              )}
              {/* Cal label on top of bar (only if has data) */}
              {!isEmpty && (
                <SvgText
                  x={x + BAR_W / 2} y={barY - 6}
                  fontSize={8.5}
                  fill={day.isToday ? colors.accent : isOver ? colors.destructive : colors.mutedForeground}
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {day.calories >= 1000
                    ? `${(day.calories / 1000).toFixed(1)}k`
                    : String(Math.round(day.calories))}
                </SvgText>
              )}
              {/* Day label */}
              <SvgText
                x={x + BAR_W / 2}
                y={BAR_AREA_H + LABEL_H - 6}
                fontSize={10}
                fill={day.isToday ? colors.foreground : colors.mutedForeground}
                textAnchor="middle"
                fontWeight={day.isToday ? "700" : "400"}
              >
                {day.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      {/* Legend */}
      <View style={styles.chartLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.accent }]} />
          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Today</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Under goal</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.destructive }]} />
          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Over goal</Text>
        </View>
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, workoutLogs, scheduleEvents, foodLogs, getTodayStats, incrementWater, decrementWater } = useApp();

  const todayStr = new Date().toISOString().split("T")[0];
  const stats = getTodayStats();
  const caloriesPct = Math.min(stats.calories / Math.max(profile.goalCalories, 1), 1);

  const todayEvents = useMemo(() =>
    scheduleEvents.filter(e => e.date === todayStr).slice(0, 3),
    [scheduleEvents, todayStr]
  );

  const recentWorkout = workoutLogs[0];
  const weekWorkouts = useMemo(() => {
    const d = new Date(); d.setDate(d.getDate() - 7);
    const week = d.toISOString().split("T")[0];
    return workoutLogs.filter(w => w.date >= week).length;
  }, [workoutLogs]);

  // Build 7-day calorie data
  const weekData = useMemo(() => {
    const days: { date: string; label: string; calories: number; isToday: boolean }[] = [];
    const DAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const log = foodLogs.find(l => l.date === dateStr);
      let calories = 0;
      if (log) {
        log.meals.forEach(m => m.items.forEach(item => { calories += item.calories; }));
      }
      // Today's calories come from live stats (not persisted yet)
      if (dateStr === todayStr) calories = stats.calories;
      days.push({
        date: dateStr,
        label: i === 0 ? "Today" : DAY_LABELS[d.getDay()],
        calories: Math.round(calories),
        isToday: dateStr === todayStr,
      });
    }
    return days;
  }, [foodLogs, todayStr, stats.calories]);

  const totalWeekCal = weekData.reduce((s, d) => s + d.calories, 0);
  const avgDailyCal = Math.round(totalWeekCal / 7);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const eventTypeColor = (type: string) => {
    switch (type) {
      case "gym": return colors.primary;
      case "game": return "#FFB800";
      case "practice": return colors.accent;
      case "rest": return colors.mutedForeground;
      default: return colors.primary;
    }
  };

  const timeGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning,";
    if (h < 17) return "Good afternoon,";
    return "Good evening,";
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 120 : 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>{timeGreeting()}</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{profile.name}</Text>
        </View>
        <View style={[styles.streakBadge, { backgroundColor: colors.primary + "22" }]}>
          <MaterialCommunityIcons name="fire" size={16} color={colors.primary} />
          <Text style={[styles.streakText, { color: colors.primary }]}>{weekWorkouts} this week</Text>
        </View>
      </View>

      {/* Today's Calories */}
      <View style={[styles.calorieCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.calorieRow}>
          <View>
            <Text style={[styles.calorieNumber, { color: colors.foreground }]}>{Math.round(stats.calories)}</Text>
            <Text style={[styles.calorieLabel, { color: colors.mutedForeground }]}>of {profile.goalCalories} kcal</Text>
          </View>
          <View style={[styles.calorieBig, { borderColor: colors.border }]}>
            <View style={[styles.calorieProgress, {
              borderColor: caloriesPct >= 1 ? colors.destructive : colors.primary,
            }]} />
            <Text style={[styles.caloriePct, { color: colors.primary }]}>{Math.round(caloriesPct * 100)}%</Text>
          </View>
        </View>
        <View style={[styles.calorieBar, { backgroundColor: colors.border }]}>
          <View style={[styles.calorieBarFill, {
            width: `${caloriesPct * 100}%`,
            backgroundColor: caloriesPct >= 1 ? colors.destructive : colors.primary,
          }]} />
        </View>
        <View style={styles.macrosRow}>
          <MacroBar label="Protein" value={stats.protein} goal={profile.goalProtein} color={colors.primary} />
          <MacroBar label="Carbs" value={stats.carbs} goal={profile.goalCarbs} color="#FFB800" />
          <MacroBar label="Fat" value={stats.fat} goal={profile.goalFat} color={colors.accent} />
        </View>
      </View>

      {/* Weekly Calorie Chart */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.chartHeader}>
          <View style={styles.sectionHeader}>
            <Ionicons name="bar-chart" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Weekly Calories</Text>
          </View>
          <View style={styles.avgBadge}>
            <Text style={[styles.avgLabel, { color: colors.mutedForeground }]}>avg </Text>
            <Text style={[styles.avgValue, { color: colors.foreground }]}>
              {avgDailyCal > 0 ? avgDailyCal.toLocaleString() : "--"}
            </Text>
            <Text style={[styles.avgLabel, { color: colors.mutedForeground }]}> kcal/day</Text>
          </View>
        </View>
        <WeeklyCalorieChart weekData={weekData} goal={profile.goalCalories} />
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <StatCard
          icon={<MaterialCommunityIcons name="dumbbell" size={18} color={colors.primary} />}
          value={`${weekWorkouts}`}
          label="Workouts"
          color={colors.primary}
        />
        <StatCard
          icon={<Ionicons name="calendar" size={18} color="#FFB800" />}
          value={`${todayEvents.length}`}
          label="Today"
          color="#FFB800"
        />
        <StatCard
          icon={<Ionicons name="water" size={18} color="#4DA6FF" />}
          value={`${profile.waterGlasses}/${profile.goalWaterGlasses}`}
          label="Water"
          color="#4DA6FF"
        />
      </View>

      {/* Water Tracker */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="water" size={18} color="#4DA6FF" />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Hydration</Text>
        </View>
        <View style={styles.waterRow}>
          {Array.from({ length: profile.goalWaterGlasses }).map((_, i) => (
            <View
              key={i}
              style={[styles.waterGlass, {
                backgroundColor: i < profile.waterGlasses ? "#4DA6FF" : colors.border,
              }]}
            />
          ))}
        </View>
        <View style={styles.waterControls}>
          <Pressable
            style={[styles.waterBtn, { backgroundColor: colors.secondary }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); decrementWater(); }}
          >
            <Ionicons name="remove" size={20} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.waterCount, { color: colors.foreground }]}>{profile.waterGlasses} glasses</Text>
          <Pressable
            style={[styles.waterBtn, { backgroundColor: "#4DA6FF" }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); incrementWater(); }}
          >
            <Ionicons name="add" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>

      {/* Today's Schedule */}
      {todayEvents.length > 0 && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="calendar" size={18} color="#FFB800" />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Today's Schedule</Text>
          </View>
          {todayEvents.map(ev => (
            <View key={ev.id} style={[styles.eventRow, { borderLeftColor: eventTypeColor(ev.type) }]}>
              <View>
                <Text style={[styles.eventTitle, { color: ev.completed ? colors.mutedForeground : colors.foreground }]}>
                  {ev.title}
                </Text>
                <Text style={[styles.eventTime, { color: colors.mutedForeground }]}>{ev.time}</Text>
              </View>
              <View style={[styles.eventTypeBadge, { backgroundColor: eventTypeColor(ev.type) + "22" }]}>
                <Text style={[styles.eventTypeText, { color: eventTypeColor(ev.type) }]}>{ev.type}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Recent Workout */}
      {recentWorkout && (
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="dumbbell" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Last Workout</Text>
          </View>
          <Text style={[styles.workoutName, { color: colors.foreground }]}>{recentWorkout.name}</Text>
          <Text style={[styles.workoutMeta, { color: colors.mutedForeground }]}>
            {recentWorkout.exercises.length} exercises · {recentWorkout.duration} min · {recentWorkout.date}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, marginBottom: 20 },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  name: { fontSize: 24, fontFamily: "Inter_700Bold" },
  streakBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  streakText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  calorieCard: { marginHorizontal: 16, borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 16 },
  calorieRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  calorieNumber: { fontSize: 36, fontFamily: "Inter_700Bold", lineHeight: 40 },
  calorieLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  calorieBig: { width: 64, height: 64, borderRadius: 32, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  calorieProgress: { position: "absolute", inset: -3, borderRadius: 35, borderWidth: 3, borderTopColor: "transparent", borderRightColor: "transparent" },
  caloriePct: { fontSize: 14, fontFamily: "Inter_700Bold" },
  calorieBar: { height: 6, borderRadius: 3, marginBottom: 16, overflow: "hidden" },
  calorieBarFill: { height: "100%", borderRadius: 3 },
  macrosRow: { gap: 10 },
  macroBarContainer: { gap: 4 },
  macroBarHeader: { flexDirection: "row", justifyContent: "space-between" },
  macroLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  macroValue: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  macroTrack: { height: 5, borderRadius: 3, overflow: "hidden" },
  macroFill: { height: "100%", borderRadius: 3 },
  section: { marginHorizontal: 16, borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 14 },
  chartHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  avgBadge: { flexDirection: "row", alignItems: "baseline" },
  avgLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  avgValue: { fontSize: 14, fontFamily: "Inter_700Bold" },
  chartWrap: { alignItems: "center", paddingTop: 4 },
  chartLegend: { flexDirection: "row", gap: 14, marginTop: 10, alignSelf: "flex-start" },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, marginBottom: 16 },
  statCard: { flex: 1, borderRadius: 14, padding: 12, borderWidth: 1, alignItems: "center", gap: 4 },
  statIconWrap: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  waterRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
  waterGlass: { width: 28, height: 34, borderRadius: 8 },
  waterControls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  waterBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  waterCount: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  eventRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingLeft: 10, borderLeftWidth: 3, marginBottom: 8 },
  eventTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  eventTime: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  eventTypeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  eventTypeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  workoutName: { fontSize: 16, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  workoutMeta: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
