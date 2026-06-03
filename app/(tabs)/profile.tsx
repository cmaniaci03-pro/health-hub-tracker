import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { confirmDelete } from "@/utils/confirmDelete";

import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import {
  cmToDisplayHeight,
  convertWeight,
  displayHeightToCm,
  fmtHeight,
  heightLabel,
  inputToKg,
  weightUnit,
  type UnitSystem,
} from "@/utils/units";

function SettingRow({ label, value, unit, onEdit }: {
  label: string;
  value: string | number;
  unit?: string;
  onEdit: (val: string) => void;
}) {
  const colors = useColors();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const save = () => {
    onEdit(draft);
    setEditing(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.settingLabel, { color: colors.mutedForeground }]}>{label}</Text>
      {editing ? (
        <View style={styles.editRow}>
          <TextInput
            style={[styles.editInput, { color: colors.foreground, borderColor: colors.primary }]}
            value={draft}
            onChangeText={setDraft}
            keyboardType="numeric"
            autoFocus
            selectTextOnFocus
          />
          {unit && <Text style={[styles.unit, { color: colors.mutedForeground }]}>{unit}</Text>}
          <Pressable onPress={save}>
            <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={() => { setDraft(String(value)); setEditing(true); }} style={styles.valueRow}>
          <Text style={[styles.settingValue, { color: colors.foreground }]}>{value}</Text>
          {unit && <Text style={[styles.unit, { color: colors.mutedForeground }]}>{unit}</Text>}
          <Ionicons name="pencil" size={14} color={colors.mutedForeground} style={{ marginLeft: 4 }} />
        </Pressable>
      )}
    </View>
  );
}

function StatRow({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "20" }]}>{icon}</View>
      <Text style={[styles.statLabel, { color: colors.foreground }]}>{label}</Text>
      <Text style={[styles.statValue, { color: colors.primary }]}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, updateProfile, workoutLogs, scheduleEvents } = useApp();
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);

  const totalWorkouts = workoutLogs.length;
  const totalSets = workoutLogs.reduce((s, w) => s + w.exercises.reduce((a, e) => a + e.sets.length, 0), 0);
  const completedEvents = scheduleEvents.filter(e => e.completed).length;
  const totalEvents = scheduleEvents.length;

  const sys: UnitSystem = profile.unitSystem ?? "metric";
  const bmi = profile.weight / Math.pow(profile.height / 100, 2);
  const displayWeight = parseFloat(convertWeight(profile.weight, sys).toFixed(1));
  const displayHeight = parseFloat(cmToDisplayHeight(profile.height, sys).toFixed(sys === "imperial" ? 1 : 0));

  const saveName = () => {
    if (nameDraft.trim()) updateProfile({ name: nameDraft.trim() });
    setEditingName(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const resetAll = () => {
    confirmDelete(
      "Reset All Data",
      "This will delete all workouts, food logs, and schedule events. Cannot be undone.",
      async () => {
        const AsyncStorage = (await import("@react-native-async-storage/async-storage")).default;
        await AsyncStorage.clear();
        Alert.alert("Done", "All data cleared. Please restart the app.");
      },
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 120 : 100 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar & Name */}
      <View style={styles.profileHeader}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={styles.avatarText}>{profile.name.charAt(0).toUpperCase()}</Text>
        </View>
        {editingName ? (
          <View style={styles.nameEdit}>
            <TextInput
              style={[styles.nameInput, { color: colors.foreground, borderColor: colors.primary }]}
              value={nameDraft}
              onChangeText={setNameDraft}
              autoFocus
              selectTextOnFocus
            />
            <Pressable onPress={saveName}>
              <Ionicons name="checkmark-circle" size={28} color={colors.primary} />
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.nameRow} onPress={() => setEditingName(true)}>
            <Text style={[styles.profileName, { color: colors.foreground }]}>{profile.name}</Text>
            <Ionicons name="pencil" size={16} color={colors.mutedForeground} />
          </Pressable>
        )}
        <Text style={[styles.bmiText, { color: colors.mutedForeground }]}>{fmtHeight(profile.height, sys)} · {displayWeight} {weightUnit(sys)}</Text>
      </View>

      {/* Stats */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Your Stats</Text>
        <StatRow icon={<MaterialCommunityIcons name="dumbbell" size={16} color={colors.primary} />} label="Total Workouts" value={String(totalWorkouts)} color={colors.primary} />
        <StatRow icon={<MaterialCommunityIcons name="weight-lifter" size={16} color="#FFB800" />} label="Total Sets" value={String(totalSets)} color="#FFB800" />
        <StatRow icon={<Ionicons name="calendar" size={16} color={colors.accent} />} label="Events Completed" value={`${completedEvents}/${totalEvents}`} color={colors.accent} />
      </View>

      {/* Preferences */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Preferences</Text>
        <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
          <Text style={[styles.settingLabel, { color: colors.foreground }]}>Units</Text>
          <View style={[styles.unitToggle, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
            {(["metric", "imperial"] as const).map(option => (
              <Pressable
                key={option}
                style={[styles.unitBtn, sys === option && { backgroundColor: colors.primary }]}
                onPress={() => updateProfile({ unitSystem: option })}
              >
                <Text style={[styles.unitBtnText, { color: sys === option ? "#fff" : colors.mutedForeground }]}>
                  {option === "metric" ? "Metric (kg/km)" : "Imperial (lbs/mi)"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* Body Metrics */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Body Metrics</Text>
        <SettingRow label="Weight" value={displayWeight} unit={weightUnit(sys)} onEdit={v => updateProfile({ weight: inputToKg(parseFloat(v) || displayWeight, sys) })} />
        <SettingRow label={heightLabel(sys)} value={displayHeight} unit={sys === "imperial" ? "in" : "cm"} onEdit={v => updateProfile({ height: displayHeightToCm(parseFloat(v) || displayHeight, sys) })} />
        <View style={[styles.settingRow, { borderBottomColor: "transparent" }]}>
          <Text style={[styles.settingLabel, { color: colors.foreground }]}>BMI</Text>
          <Text style={[styles.settingValue, { color: colors.foreground }]}>{bmi.toFixed(1)}</Text>
        </View>
      </View>

      {/* Nutrition Goals */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Daily Goals</Text>
        <SettingRow label="Calories" value={profile.goalCalories} unit="kcal" onEdit={v => updateProfile({ goalCalories: parseInt(v) || profile.goalCalories })} />
        <SettingRow label="Protein" value={profile.goalProtein} unit="g" onEdit={v => updateProfile({ goalProtein: parseInt(v) || profile.goalProtein })} />
        <SettingRow label="Carbs" value={profile.goalCarbs} unit="g" onEdit={v => updateProfile({ goalCarbs: parseInt(v) || profile.goalCarbs })} />
        <SettingRow label="Fat" value={profile.goalFat} unit="g" onEdit={v => updateProfile({ goalFat: parseInt(v) || profile.goalFat })} />
        <SettingRow label="Water" value={profile.goalWaterGlasses} unit="glasses" onEdit={v => updateProfile({ goalWaterGlasses: parseInt(v) || profile.goalWaterGlasses })} />
      </View>

      {/* Danger Zone */}
      <Pressable
        style={[styles.resetBtn, { borderColor: colors.destructive }]}
        onPress={resetAll}
      >
        <Ionicons name="trash-outline" size={16} color={colors.destructive} />
        <Text style={[styles.resetText, { color: colors.destructive }]}>Reset All Data</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  profileHeader: { alignItems: "center", paddingHorizontal: 20, marginBottom: 20, gap: 8 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#fff" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  profileName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  nameEdit: { flexDirection: "row", alignItems: "center", gap: 10 },
  nameInput: { fontSize: 20, fontFamily: "Inter_700Bold", borderBottomWidth: 2, paddingBottom: 4, minWidth: 150, textAlign: "center" },
  bmiBadge: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 20 },
  bmiText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sectionCard: { marginHorizontal: 16, borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 14 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 12 },
  statRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, gap: 12 },
  statIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  statLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  statValue: { fontSize: 14, fontFamily: "Inter_700Bold" },
  settingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1 },
  settingLabel: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  settingValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  valueRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  editRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  editInput: { width: 70, borderBottomWidth: 2, fontSize: 14, fontFamily: "Inter_600SemiBold", textAlign: "right", paddingBottom: 2 },
  unit: { fontSize: 12, fontFamily: "Inter_400Regular" },
  resetBtn: { marginHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 13, borderRadius: 12, borderWidth: 1.5, marginTop: 4 },
  resetText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  unitToggle: { flexDirection: "row", borderRadius: 10, borderWidth: 1, overflow: "hidden", marginVertical: 4 },
  unitBtn: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
  unitBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
