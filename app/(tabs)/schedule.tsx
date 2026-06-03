import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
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

import { ScheduleEvent, genId, useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { confirmDelete } from "@/utils/confirmDelete";

const EVENT_TYPES: ScheduleEvent["type"][] = ["gym", "game", "practice", "rest", "other"];
const EVENT_ICONS: Record<ScheduleEvent["type"], { lib: string; name: string }> = {
  gym: { lib: "material", name: "dumbbell" },
  game: { lib: "ionicons", name: "trophy" },
  practice: { lib: "ionicons", name: "fitness" },
  rest: { lib: "ionicons", name: "moon" },
  other: { lib: "ionicons", name: "calendar" },
};

function eventTypeColor(type: ScheduleEvent["type"], colors: ReturnType<typeof useColors>) {
  switch (type) {
    case "gym": return colors.primary;
    case "game": return "#FFB800";
    case "practice": return colors.accent;
    case "rest": return "#4DA6FF";
    default: return colors.mutedForeground;
  }
}

function EventIcon({ type, color, size = 18 }: { type: ScheduleEvent["type"]; color: string; size?: number }) {
  const ic = EVENT_ICONS[type];
  if (ic.lib === "material") return <MaterialCommunityIcons name={ic.name as any} size={size} color={color} />;
  return <Ionicons name={ic.name as any} size={size} color={color} />;
}

function EventCard({ event, onToggle, onDelete }: {
  event: ScheduleEvent;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const colors = useColors();
  const color = eventTypeColor(event.type, colors);

  return (
    <Pressable
      style={[styles.eventCard, {
        backgroundColor: colors.card,
        borderColor: colors.border,
        opacity: event.completed ? 0.6 : 1,
      }]}
      onPress={onToggle}
      onLongPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        confirmDelete(event.title, "Delete this event?", onDelete);
      }}
    >
      <View style={[styles.eventColorBar, { backgroundColor: color }]} />
      <View style={[styles.eventIconWrap, { backgroundColor: color + "20" }]}>
        <EventIcon type={event.type} color={color} />
      </View>
      <View style={styles.eventContent}>
        <Text style={[styles.eventTitle, {
          color: colors.foreground,
          textDecorationLine: event.completed ? "line-through" : "none",
        }]}>{event.title}</Text>
        <View style={styles.eventMeta}>
          <Ionicons name="time-outline" size={12} color={colors.mutedForeground} />
          <Text style={[styles.eventTime, { color: colors.mutedForeground }]}>{event.time}</Text>
          <View style={[styles.typeBadge, { backgroundColor: color + "20" }]}>
            <Text style={[styles.typeBadgeText, { color }]}>{event.type}</Text>
          </View>
        </View>
        {event.notes ? <Text style={[styles.eventNotes, { color: colors.mutedForeground }]} numberOfLines={1}>{event.notes}</Text> : null}
      </View>
      <View style={[styles.checkCircle, {
        borderColor: event.completed ? color : colors.border,
        backgroundColor: event.completed ? color : "transparent",
      }]}>
        {event.completed && <Ionicons name="checkmark" size={14} color="#fff" />}
      </View>
    </Pressable>
  );
}

export default function ScheduleScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { scheduleEvents, addScheduleEvent, deleteScheduleEvent, toggleEventCompleted } = useApp();

  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ScheduleEvent["type"]>("gym");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [time, setTime] = useState("08:00");
  const [notes, setNotes] = useState("");
  const [filter, setFilter] = useState<"upcoming" | "today" | "all">("upcoming");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const todayStr = new Date().toISOString().split("T")[0];

  const filteredEvents = useMemo(() => {
    switch (filter) {
      case "today": return scheduleEvents.filter(e => e.date === todayStr);
      case "upcoming": return scheduleEvents.filter(e => e.date >= todayStr && !e.completed);
      default: return scheduleEvents;
    }
  }, [scheduleEvents, filter, todayStr]);

  const grouped = useMemo(() => {
    const groups: Record<string, ScheduleEvent[]> = {};
    filteredEvents.forEach(e => {
      if (!groups[e.date]) groups[e.date] = [];
      groups[e.date].push(e);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredEvents]);

  const saveEvent = () => {
    if (!title.trim()) {
      Alert.alert("Required", "Please enter an event title.");
      return;
    }
    const event: ScheduleEvent = { id: genId(), title: title.trim(), type, date, time, notes, completed: false };
    addScheduleEvent(event);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTitle(""); setType("gym"); setDate(todayStr); setTime("08:00"); setNotes("");
    setModalVisible(false);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr + "T12:00:00");
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    if (dateStr === todayStr) return "Today";
    if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Schedule</Text>
        <Pressable
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </View>

      {/* Filter Tabs */}
      <View style={[styles.filterRow, { borderBottomColor: colors.border }]}>
        {(["upcoming", "today", "all"] as const).map(f => (
          <Pressable key={f} style={[styles.filterTab, filter === f && styles.filterTabActive, filter === f && { borderBottomColor: colors.primary }]} onPress={() => setFilter(f)}>
            <Text style={[styles.filterText, { color: filter === f ? colors.primary : colors.mutedForeground }]}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      {grouped.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="calendar-outline" size={48} color={colors.border} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No events</Text>
          <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
            {filter === "today" ? "Nothing scheduled for today" : "Tap + to add an event"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={grouped}
          keyExtractor={([d]) => d}
          contentContainerStyle={{ padding: 16, paddingBottom: Platform.OS === "web" ? 120 : 100, gap: 20 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: [date, events] }) => (
            <View>
              <Text style={[styles.dateHeader, { color: colors.mutedForeground }]}>{formatDate(date)}</Text>
              <View style={{ gap: 10 }}>
                {events.map(ev => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    onToggle={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); toggleEventCompleted(ev.id); }}
                    onDelete={() => deleteScheduleEvent(ev.id)}
                  />
                ))}
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setModalVisible(false)}>
              <Text style={[styles.cancel, { color: colors.mutedForeground }]}>Cancel</Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Event</Text>
            <Pressable onPress={saveEvent}>
              <Text style={[styles.save, { color: colors.primary }]}>Add</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <Text style={[styles.label, { color: colors.mutedForeground }]}>Title</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
              value={title}
              onChangeText={setTitle}
              placeholder="Event title"
              placeholderTextColor={colors.mutedForeground}
              autoFocus
            />

            <Text style={[styles.label, { color: colors.mutedForeground }]}>Type</Text>
            <View style={styles.typeRow}>
              {EVENT_TYPES.map(t => {
                const col = eventTypeColor(t, colors);
                const active = type === t;
                return (
                  <Pressable
                    key={t}
                    style={[styles.typeChip, { borderColor: active ? col : colors.border, backgroundColor: active ? col + "20" : colors.secondary }]}
                    onPress={() => setType(t)}
                  >
                    <EventIcon type={t} color={active ? col : colors.mutedForeground} size={16} />
                    <Text style={[styles.typeChipText, { color: active ? col : colors.mutedForeground }]}>{t}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Date (YYYY-MM-DD)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
                  value={date}
                  onChangeText={setDate}
                  placeholder="2026-01-15"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.mutedForeground }]}>Time (HH:MM)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
                  value={time}
                  onChangeText={setTime}
                  placeholder="08:00"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: colors.mutedForeground }]}>Notes (optional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g. Location, opponent..."
              placeholderTextColor={colors.mutedForeground}
              multiline
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold" },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  filterRow: { flexDirection: "row", paddingHorizontal: 20, borderBottomWidth: 1 },
  filterTab: { flex: 1, paddingVertical: 10, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  filterTabActive: {},
  filterText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyText: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  dateHeader: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8 },
  eventCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, overflow: "hidden", gap: 12 },
  eventColorBar: { width: 4, alignSelf: "stretch" },
  eventIconWrap: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  eventContent: { flex: 1, paddingVertical: 12 },
  eventTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  eventMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  eventTime: { fontSize: 12, fontFamily: "Inter_400Regular" },
  typeBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginLeft: 4 },
  typeBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  eventNotes: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4 },
  checkCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center", marginRight: 12 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, paddingTop: 20, borderBottomWidth: 1 },
  cancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  save: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  form: { padding: 16, gap: 4, paddingBottom: 80 },
  label: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 6, marginTop: 10 },
  input: { borderRadius: 10, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", borderWidth: 1 },
  notesInput: { minHeight: 80, textAlignVertical: "top" as any },
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
  typeChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5 },
  typeChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  row: { flexDirection: "row", gap: 12 },
});
