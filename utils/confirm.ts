import { Alert, Platform } from "react-native";

/**
 * Two-button confirmation. Native: the system alert. Web (the local browser
 * preview only): `window.confirm`, because react-native-web's `Alert.alert`
 * shows nothing and the action would never run.
 */
export function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  destructive = false,
) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}

${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    {
      text: confirmLabel,
      style: destructive ? "destructive" : "default",
      onPress: onConfirm,
    },
  ]);
}
