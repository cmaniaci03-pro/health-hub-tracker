import { Alert, Platform } from "react-native";

export function confirmDelete(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === "web") {
    const msg = message ? `${title}\n\n${message}` : title;
    if (window.confirm(msg)) onConfirm();
  } else {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onConfirm },
    ]);
  }
}
