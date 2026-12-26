import { Platform } from "react-native";

/** Üzən tab bar + safe area üçün məzmun boşluğu */
export const TAB_BAR_HEIGHT = Platform.OS === "ios" ? 88 : 80;
export const HORIZONTAL_PAD = 20;
export const GRID_GAP = 12;