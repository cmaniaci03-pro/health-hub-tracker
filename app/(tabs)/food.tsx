import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { AdBanner } from "@/components/AdBanner";
import { confirmDelete } from "@/utils/confirmDelete";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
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

import { FoodItem, genId, useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";

const FOOD_DB: Array<{ name: string; cal: number; protein: number; carbs: number; fat: number; unit: string }> = [
  { name: "Chicken Breast (100g)", cal: 165, protein: 31, carbs: 0, fat: 3.6, unit: "100g" },
  { name: "Brown Rice (100g)", cal: 216, protein: 5, carbs: 45, fat: 1.8, unit: "100g" },
  { name: "Eggs (1 large)", cal: 78, protein: 6, carbs: 0.6, fat: 5, unit: "1 egg" },
  { name: "Banana", cal: 89, protein: 1.1, carbs: 23, fat: 0.3, unit: "1 medium" },
  { name: "Greek Yogurt (150g)", cal: 100, protein: 17, carbs: 6, fat: 0.7, unit: "150g" },
  { name: "Oats (100g)", cal: 389, protein: 17, carbs: 66, fat: 7, unit: "100g" },
  { name: "Salmon (100g)", cal: 208, protein: 20, carbs: 0, fat: 13, unit: "100g" },
  { name: "Broccoli (100g)", cal: 34, protein: 2.8, carbs: 7, fat: 0.4, unit: "100g" },
  { name: "Whey Protein (30g)", cal: 120, protein: 25, carbs: 3, fat: 1.5, unit: "1 scoop" },
  { name: "Sweet Potato (100g)", cal: 86, protein: 1.6, carbs: 20, fat: 0.1, unit: "100g" },
  { name: "Avocado (50g)", cal: 80, protein: 1, carbs: 4.3, fat: 7.3, unit: "50g" },
  { name: "Whole Milk (200ml)", cal: 124, protein: 6.6, carbs: 9.6, fat: 7, unit: "200ml" },
  { name: "Almonds (30g)", cal: 174, protein: 6, carbs: 6, fat: 15, unit: "30g" },
  { name: "White Bread (1 slice)", cal: 75, protein: 2.7, carbs: 14, fat: 1, unit: "1 slice" },
  { name: "Pasta (100g dry)", cal: 371, protein: 13, carbs: 75, fat: 1.5, unit: "100g" },
  { name: "Tuna (1 can, 140g)", cal: 150, protein: 33, carbs: 0, fat: 1, unit: "1 can" },
  { name: "Cottage Cheese (100g)", cal: 98, protein: 11, carbs: 3.4, fat: 4.3, unit: "100g" },
  { name: "Apple", cal: 52, protein: 0.3, carbs: 14, fat: 0.2, unit: "1 medium" },
  { name: "Orange juice (200ml)", cal: 88, protein: 1.4, carbs: 21, fat: 0.4, unit: "200ml" },
  { name: "Peanut Butter (2 tbsp)", cal: 188, protein: 8, carbs: 6, fat: 16, unit: "2 tbsp" },
];

const MEALS = ["Breakfast", "Lunch", "Dinner", "Snacks"];

type AddMode = "search" | "camera" | "ai" | "custom";

function MacroChip({ label, value, color }: { label: string; value: number; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.macroChip, { backgroundColor: color + "20" }]}>
      <Text style={[styles.macroChipVal, { color }]}>{Math.round(value)}g</Text>
      <Text style={[styles.macroChipLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

function AIResultCard({
  result,
  onConfirm,
  onRetry,
  mealName,
  previewUri,
}: {
  result: FoodItem;
  onConfirm: () => void;
  onRetry: () => void;
  mealName: string;
  previewUri?: string;
}) {
  const colors = useColors();
  return (
    <View style={[styles.aiResult, { backgroundColor: colors.card, borderColor: colors.accent + "60" }]}>
      {previewUri && (
        <Image source={{ uri: previewUri }} style={styles.previewImage} resizeMode="cover" />
      )}
      <View style={styles.aiResultHeader}>
        <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
        <Text style={[styles.aiResultTitle, { color: colors.foreground }]}>{result.name}</Text>
      </View>
      <Text style={[styles.aiResultUnit, { color: colors.mutedForeground }]}>{result.unit}</Text>
      <View style={styles.aiResultMacros}>
        <View style={styles.aiMacro}>
          <Text style={[styles.aiMacroVal, { color: colors.foreground }]}>{result.calories}</Text>
          <Text style={[styles.aiMacroLabel, { color: colors.mutedForeground }]}>kcal</Text>
        </View>
        <View style={styles.aiMacro}>
          <Text style={[styles.aiMacroVal, { color: colors.primary }]}>{result.protein}g</Text>
          <Text style={[styles.aiMacroLabel, { color: colors.mutedForeground }]}>protein</Text>
        </View>
        <View style={styles.aiMacro}>
          <Text style={[styles.aiMacroVal, { color: "#FFB800" }]}>{result.carbs}g</Text>
          <Text style={[styles.aiMacroLabel, { color: colors.mutedForeground }]}>carbs</Text>
        </View>
        <View style={styles.aiMacro}>
          <Text style={[styles.aiMacroVal, { color: colors.accent }]}>{result.fat}g</Text>
          <Text style={[styles.aiMacroLabel, { color: colors.mutedForeground }]}>fat</Text>
        </View>
      </View>
      <View style={styles.aiResultActions}>
        <Pressable style={[styles.retryBtn, { borderColor: colors.border }]} onPress={onRetry}>
          <Ionicons name="refresh" size={16} color={colors.mutedForeground} />
          <Text style={[styles.retryBtnText, { color: colors.mutedForeground }]}>Retake</Text>
        </Pressable>
        <Pressable style={[styles.confirmBtn, { backgroundColor: colors.accent, flex: 1 }]} onPress={onConfirm}>
          <Ionicons name="add-circle" size={18} color="#fff" />
          <Text style={styles.confirmBtnText}>Add to {mealName}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function FoodScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile, getTodayStats, getTodayFoodLog, addMealItem, removeMealItem } = useApp();

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState("Breakfast");
  const [mode, setMode] = useState<AddMode>("search");
  const [search, setSearch] = useState("");

  // Shared AI result state (used by both camera and text AI modes)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<FoodItem | null>(null);
  const [capturedImageUri, setCapturedImageUri] = useState<string | undefined>();

  // Text AI mode
  const [aiDescription, setAiDescription] = useState("");

  // Custom mode
  const [customName, setCustomName] = useState("");
  const [customCal, setCustomCal] = useState("");
  const [customProtein, setCustomProtein] = useState("");
  const [customCarbs, setCustomCarbs] = useState("");
  const [customFat, setCustomFat] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const stats = getTodayStats();
  const foodLog = getTodayFoodLog();
  const caloriePct = Math.min(stats.calories / Math.max(profile.goalCalories, 1), 1);

  const filtered = useMemo(
    () => FOOD_DB.filter(f => f.name.toLowerCase().includes(search.toLowerCase())),
    [search]
  );

  const resetAIState = () => {
    setAiResult(null);
    setCapturedImageUri(undefined);
    setAiDescription("");
  };

  const openAdd = (meal: string) => {
    setSelectedMeal(meal);
    setSearch("");
    setMode("search");
    resetAIState();
    setAddModalVisible(true);
  };

  const addFromDB = (food: typeof FOOD_DB[0]) => {
    addMealItem(selectedMeal, {
      id: genId(), name: food.name, calories: food.cal,
      protein: food.protein, carbs: food.carbs, fat: food.fat,
      amount: 1, unit: food.unit,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAddModalVisible(false);
  };

  const confirmAIResult = () => {
    if (!aiResult) return;
    addMealItem(selectedMeal, aiResult);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAddModalVisible(false);
  };

  const analyzeWithAI = async () => {
    if (!aiDescription.trim()) return;
    setAiLoading(true);
    setAiResult(null);
    try {
      const base = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;
      const res = await fetch(`${base}/api/food/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: aiDescription.trim() }),
      });
      if (!res.ok) throw new Error("Analysis failed");
      const data = await res.json();
      setAiResult({
        id: genId(), name: data.name ?? aiDescription.trim(),
        calories: Math.round(data.calories ?? 0), protein: Math.round(data.protein ?? 0),
        carbs: Math.round(data.carbs ?? 0), fat: Math.round(data.fat ?? 0),
        amount: 1, unit: data.unit ?? "serving",
      });
    } catch {
      Alert.alert("Error", "Could not analyze food. Try again or use manual entry.");
    } finally {
      setAiLoading(false);
    }
  };

  const scanWithCamera = async (useCamera: boolean) => {
    resetAIState();
    try {
      let result: ImagePicker.ImagePickerResult;
      if (useCamera) {
        if (Platform.OS !== "web") {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== "granted") {
            Alert.alert("Permission needed", "Camera access is required to scan food.");
            return;
          }
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
          base64: true,
          allowsEditing: true,
          aspect: [4, 3],
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
          base64: true,
          allowsEditing: true,
          aspect: [4, 3],
        });
      }

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      if (!asset.base64) {
        Alert.alert("Error", "Could not read image data.");
        return;
      }

      setCapturedImageUri(asset.uri);
      setAiLoading(true);

      const base = `https://${process.env.EXPO_PUBLIC_DOMAIN}`;
      const mime = asset.mimeType ?? "image/jpeg";
      const scanRes = await fetch(`${base}/api/food/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: asset.base64, mediaType: mime }),
      });

      if (!scanRes.ok) throw new Error("Scan failed");
      const data = await scanRes.json();

      setAiResult({
        id: genId(), name: data.name ?? "Scanned food",
        calories: Math.round(data.calories ?? 0), protein: Math.round(data.protein ?? 0),
        carbs: Math.round(data.carbs ?? 0), fat: Math.round(data.fat ?? 0),
        amount: 1, unit: data.unit ?? "serving",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Scan failed", "Could not analyze the image. Try again or use text entry.");
      setCapturedImageUri(undefined);
    } finally {
      setAiLoading(false);
    }
  };

  const addCustom = () => {
    if (!customName.trim() || !customCal.trim()) {
      Alert.alert("Required", "Name and calories are required.");
      return;
    }
    addMealItem(selectedMeal, {
      id: genId(), name: customName.trim(),
      calories: parseFloat(customCal) || 0, protein: parseFloat(customProtein) || 0,
      carbs: parseFloat(customCarbs) || 0, fat: parseFloat(customFat) || 0,
      amount: 1, unit: "serving",
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCustomName(""); setCustomCal(""); setCustomProtein(""); setCustomCarbs(""); setCustomFat("");
    setAddModalVisible(false);
  };

  const MODES: { key: AddMode; icon: string; label: string }[] = [
    { key: "search", icon: "search", label: "Search" },
    { key: "camera", icon: "camera", label: "Camera" },
    { key: "ai", icon: "sparkles", label: "AI Text" },
    { key: "custom", icon: "create", label: "Custom" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: Platform.OS === "web" ? 120 : 100 }}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Nutrition</Text>

        {/* Daily Summary */}
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.summaryHeader}>
            <View>
              <Text style={[styles.calBig, { color: colors.foreground }]}>{Math.round(stats.calories)}</Text>
              <Text style={[styles.calLabel, { color: colors.mutedForeground }]}>/ {profile.goalCalories} kcal</Text>
            </View>
            <View style={styles.remaining}>
              <Text style={[styles.remainingVal, { color: caloriePct >= 1 ? colors.destructive : colors.accent }]}>
                {Math.max(0, profile.goalCalories - Math.round(stats.calories))}
              </Text>
              <Text style={[styles.remainingLabel, { color: colors.mutedForeground }]}>remaining</Text>
            </View>
          </View>
          <View style={[styles.calBar, { backgroundColor: colors.border }]}>
            <View style={[styles.calBarFill, {
              width: `${caloriePct * 100}%`,
              backgroundColor: caloriePct >= 1 ? colors.destructive : colors.primary,
            }]} />
          </View>
          <View style={styles.macroChips}>
            <MacroChip label="Protein" value={stats.protein} color={colors.primary} />
            <MacroChip label="Carbs" value={stats.carbs} color="#FFB800" />
            <MacroChip label="Fat" value={stats.fat} color={colors.accent} />
          </View>
        </View>

        <AdBanner />

        {/* Meals */}
        {MEALS.map(mealName => {
          const meal = foodLog.meals.find(m => m.name === mealName);
          const items = meal?.items ?? [];
          const mealCal = items.reduce((s, i) => s + i.calories, 0);
          return (
            <View key={mealName} style={[styles.mealCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.mealHeader}>
                <View>
                  <Text style={[styles.mealName, { color: colors.foreground }]}>{mealName}</Text>
                  <Text style={[styles.mealCal, { color: colors.mutedForeground }]}>{Math.round(mealCal)} kcal</Text>
                </View>
                <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => openAdd(mealName)}>
                  <Ionicons name="add" size={18} color="#fff" />
                </Pressable>
              </View>
              {items.length === 0 && (
                <Text style={[styles.emptyMeal, { color: colors.mutedForeground }]}>No items logged</Text>
              )}
              {items.map(item => (
                <View key={item.id} style={[styles.itemRow, { borderTopColor: colors.border }]}>
                  <View style={styles.itemInfo}>
                    <Text style={[styles.itemName, { color: colors.foreground }]}>{item.name}</Text>
                    <Text style={[styles.itemMacros, { color: colors.mutedForeground }]}>
                      P:{Math.round(item.protein)}g · C:{Math.round(item.carbs)}g · F:{Math.round(item.fat)}g
                    </Text>
                  </View>
                  <View style={styles.itemRight}>
                    <Text style={[styles.itemCal, { color: colors.foreground }]}>{Math.round(item.calories)}</Text>
                    <Text style={[styles.itemCalLabel, { color: colors.mutedForeground }]}>kcal</Text>
                    <Pressable
                      onPress={() => confirmDelete("Remove item?", item.name, () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); removeMealItem(mealName, item.id); })}
                      style={styles.itemDelete}
                    >
                      <Ionicons name="close" size={16} color={colors.mutedForeground} />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>

      {/* Add Food Modal */}
      <Modal visible={addModalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setAddModalVisible(false)}>
              <Ionicons name="close" size={24} color={colors.mutedForeground} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Add to {selectedMeal}</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* Mode Tabs */}
          <View style={[styles.modeSwitcher, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
            {MODES.map(m => {
              const active = mode === m.key;
              const isCam = m.key === "camera";
              return (
                <Pressable
                  key={m.key}
                  style={[styles.modeTab, active && { backgroundColor: colors.card }]}
                  onPress={() => { setMode(m.key); resetAIState(); }}
                >
                  <Ionicons
                    name={m.icon as any}
                    size={13}
                    color={active ? (isCam ? "#4DA6FF" : colors.primary) : colors.mutedForeground}
                  />
                  <Text style={[styles.modeTabText, {
                    color: active ? (isCam ? "#4DA6FF" : colors.primary) : colors.mutedForeground,
                  }]}>{m.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Search Mode */}
          {mode === "search" && (
            <>
              <View style={[styles.searchWrap, { borderBottomColor: colors.border }]}>
                <Ionicons name="search" size={18} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.searchInput, { color: colors.foreground }]}
                  value={search} onChangeText={setSearch}
                  placeholder="Search foods..." placeholderTextColor={colors.mutedForeground} autoFocus
                />
              </View>
              <FlatList
                data={filtered} keyExtractor={i => i.name} keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <Pressable style={[styles.dbItem, { borderBottomColor: colors.border }]} onPress={() => addFromDB(item)}>
                    <View style={styles.dbItemInfo}>
                      <Text style={[styles.dbItemName, { color: colors.foreground }]}>{item.name}</Text>
                      <Text style={[styles.dbItemMacros, { color: colors.mutedForeground }]}>
                        P:{item.protein}g · C:{item.carbs}g · F:{item.fat}g
                      </Text>
                    </View>
                    <Text style={[styles.dbItemCal, { color: colors.primary }]}>{item.cal} kcal</Text>
                  </Pressable>
                )}
              />
            </>
          )}

          {/* Camera Mode */}
          {mode === "camera" && (
            <ScrollView contentContainerStyle={styles.cameraForm} keyboardShouldPersistTaps="handled">
              {!aiResult && !aiLoading && (
                <>
                  <View style={[styles.cameraBanner, { backgroundColor: "#4DA6FF15", borderColor: "#4DA6FF40" }]}>
                    <Ionicons name="camera" size={18} color="#4DA6FF" />
                    <Text style={[styles.cameraBannerText, { color: "#4DA6FF" }]}>
                      Take a photo or pick from your library — AI will identify the food and estimate nutrition
                    </Text>
                  </View>

                  {Platform.OS !== "web" && (
                    <Pressable
                      style={[styles.cameraBtn, { backgroundColor: "#4DA6FF" }]}
                      onPress={() => scanWithCamera(true)}
                    >
                      <Ionicons name="camera" size={22} color="#fff" />
                      <Text style={styles.cameraBtnText}>Take Photo</Text>
                    </Pressable>
                  )}

                  <Pressable
                    style={[styles.cameraBtn, { backgroundColor: colors.secondary, borderWidth: 1, borderColor: colors.border }]}
                    onPress={() => scanWithCamera(false)}
                  >
                    <Ionicons name="images" size={22} color={colors.foreground} />
                    <Text style={[styles.cameraBtnText, { color: colors.foreground }]}>Choose from Library</Text>
                  </Pressable>

                  <View style={[styles.cameraHint, { borderColor: colors.border }]}>
                    <Ionicons name="bulb-outline" size={14} color={colors.mutedForeground} />
                    <Text style={[styles.cameraHintText, { color: colors.mutedForeground }]}>
                      Works best with clear, well-lit photos of your meal
                    </Text>
                  </View>
                </>
              )}

              {aiLoading && (
                <View style={styles.scanningView}>
                  {capturedImageUri && (
                    <Image source={{ uri: capturedImageUri }} style={styles.scanningImage} resizeMode="cover" />
                  )}
                  <View style={[styles.scanningOverlay, { backgroundColor: colors.card + "E0" }]}>
                    <ActivityIndicator size="large" color="#4DA6FF" />
                    <Text style={[styles.scanningText, { color: colors.foreground }]}>Analyzing food...</Text>
                    <Text style={[styles.scanningSubtext, { color: colors.mutedForeground }]}>
                      AI is identifying nutrients
                    </Text>
                  </View>
                </View>
              )}

              {aiResult && !aiLoading && (
                <AIResultCard
                  result={aiResult}
                  onConfirm={confirmAIResult}
                  onRetry={() => { resetAIState(); }}
                  mealName={selectedMeal}
                  previewUri={capturedImageUri}
                />
              )}
            </ScrollView>
          )}

          {/* AI Text Mode */}
          {mode === "ai" && (
            <ScrollView contentContainerStyle={styles.aiForm} keyboardShouldPersistTaps="handled">
              {!aiResult && (
                <>
                  <View style={[styles.aiBanner, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "40" }]}>
                    <Ionicons name="sparkles" size={16} color={colors.primary} />
                    <Text style={[styles.aiBannerText, { color: colors.primary }]}>
                      Describe any food and AI will estimate the nutrition
                    </Text>
                  </View>
                  <TextInput
                    style={[styles.aiInput, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]}
                    value={aiDescription} onChangeText={setAiDescription}
                    placeholder="e.g. 2 scrambled eggs with toast and butter"
                    placeholderTextColor={colors.mutedForeground}
                    multiline numberOfLines={3} textAlignVertical="top" autoFocus
                  />
                  <Pressable
                    style={[styles.analyzeBtn, { backgroundColor: aiLoading ? colors.secondary : colors.primary }]}
                    onPress={analyzeWithAI} disabled={aiLoading || !aiDescription.trim()}
                  >
                    {aiLoading
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <><Ionicons name="sparkles" size={16} color="#fff" /><Text style={styles.analyzeBtnText}>Analyze with AI</Text></>
                    }
                  </Pressable>
                </>
              )}
              {aiResult && !aiLoading && (
                <AIResultCard
                  result={aiResult}
                  onConfirm={confirmAIResult}
                  onRetry={() => resetAIState()}
                  mealName={selectedMeal}
                />
              )}
            </ScrollView>
          )}

          {/* Custom Mode */}
          {mode === "custom" && (
            <ScrollView contentContainerStyle={styles.customForm} keyboardShouldPersistTaps="handled">
              <Text style={[styles.customLabel, { color: colors.mutedForeground }]}>Food Name *</Text>
              <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={customName} onChangeText={setCustomName} placeholder="e.g. Protein Bar" placeholderTextColor={colors.mutedForeground} />
              <View style={styles.customRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.customLabel, { color: colors.mutedForeground }]}>Calories *</Text>
                  <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={customCal} onChangeText={setCustomCal} keyboardType="numeric" placeholder="0" placeholderTextColor={colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.customLabel, { color: colors.mutedForeground }]}>Protein (g)</Text>
                  <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={customProtein} onChangeText={setCustomProtein} keyboardType="numeric" placeholder="0" placeholderTextColor={colors.mutedForeground} />
                </View>
              </View>
              <View style={styles.customRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.customLabel, { color: colors.mutedForeground }]}>Carbs (g)</Text>
                  <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={customCarbs} onChangeText={setCustomCarbs} keyboardType="numeric" placeholder="0" placeholderTextColor={colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.customLabel, { color: colors.mutedForeground }]}>Fat (g)</Text>
                  <TextInput style={[styles.input, { backgroundColor: colors.secondary, color: colors.foreground, borderColor: colors.border }]} value={customFat} onChangeText={setCustomFat} keyboardType="numeric" placeholder="0" placeholderTextColor={colors.mutedForeground} />
                </View>
              </View>
              <Pressable style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={addCustom}>
                <Text style={styles.saveBtnText}>Add Food</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", paddingHorizontal: 20, marginBottom: 16 },
  summaryCard: { marginHorizontal: 16, borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 14 },
  summaryHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
  calBig: { fontSize: 40, fontFamily: "Inter_700Bold", lineHeight: 44 },
  calLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  remaining: { alignItems: "flex-end" },
  remainingVal: { fontSize: 24, fontFamily: "Inter_700Bold" },
  remainingLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  calBar: { height: 6, borderRadius: 3, marginBottom: 14, overflow: "hidden" },
  calBarFill: { height: "100%", borderRadius: 3 },
  macroChips: { flexDirection: "row", gap: 10 },
  macroChip: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: "center" },
  macroChipVal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  macroChipLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  mealCard: { marginHorizontal: 16, borderRadius: 16, padding: 14, borderWidth: 1, marginBottom: 12 },
  mealHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  mealName: { fontSize: 16, fontFamily: "Inter_700Bold" },
  mealCal: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  addBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  emptyMeal: { fontSize: 13, fontFamily: "Inter_400Regular", paddingVertical: 4 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderTopWidth: 1 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 13, fontFamily: "Inter_500Medium" },
  itemMacros: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  itemRight: { flexDirection: "row", alignItems: "center", gap: 2 },
  itemCal: { fontSize: 14, fontFamily: "Inter_700Bold" },
  itemCalLabel: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 3 },
  itemDelete: { marginLeft: 8, padding: 2 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, paddingTop: 20, borderBottomWidth: 1 },
  modalTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  modeSwitcher: { flexDirection: "row", margin: 14, borderRadius: 12, padding: 4, borderWidth: 1 },
  modeTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 7, borderRadius: 9 },
  modeTabText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingBottom: 10, borderBottomWidth: 1 },
  searchInput: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  dbItem: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  dbItemInfo: { flex: 1 },
  dbItemName: { fontSize: 14, fontFamily: "Inter_500Medium" },
  dbItemMacros: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  dbItemCal: { fontSize: 14, fontFamily: "Inter_700Bold", marginLeft: 10 },
  // Camera mode
  cameraForm: { padding: 16, gap: 14 },
  cameraBanner: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 14, borderWidth: 1 },
  cameraBannerText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  cameraBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16, borderRadius: 14 },
  cameraBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", color: "#fff" },
  cameraHint: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1 },
  cameraHintText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  scanningView: { borderRadius: 14, overflow: "hidden", minHeight: 200, alignItems: "center", justifyContent: "center" },
  scanningImage: { width: "100%", height: 220, borderRadius: 14 },
  scanningOverlay: { position: "absolute", inset: 0, alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 14 },
  scanningText: { fontSize: 17, fontFamily: "Inter_700Bold", marginTop: 8 },
  scanningSubtext: { fontSize: 13, fontFamily: "Inter_400Regular" },
  // AI text mode
  aiForm: { padding: 16, gap: 12 },
  aiBanner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, borderWidth: 1 },
  aiBannerText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  aiInput: { borderRadius: 12, padding: 14, fontSize: 14, fontFamily: "Inter_400Regular", borderWidth: 1, minHeight: 90 },
  analyzeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12 },
  analyzeBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
  // Shared AI result card
  previewImage: { width: "100%", height: 180, borderRadius: 10, marginBottom: 10 },
  aiResult: { borderRadius: 14, padding: 16, borderWidth: 1.5, gap: 10 },
  aiResultHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  aiResultTitle: { fontSize: 16, fontFamily: "Inter_700Bold", flex: 1 },
  aiResultUnit: { fontSize: 12, fontFamily: "Inter_400Regular" },
  aiResultMacros: { flexDirection: "row", justifyContent: "space-around" },
  aiMacro: { alignItems: "center" },
  aiMacroVal: { fontSize: 18, fontFamily: "Inter_700Bold" },
  aiMacroLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  aiResultActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  retryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1 },
  retryBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  confirmBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: 12 },
  confirmBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_700Bold" },
  // Custom mode
  customForm: { padding: 16, gap: 12 },
  customLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 4 },
  customRow: { flexDirection: "row", gap: 12 },
  input: { borderRadius: 10, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", borderWidth: 1 },
  saveBtn: { paddingVertical: 14, borderRadius: 12, alignItems: "center", marginTop: 8 },
  saveBtnText: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
});
