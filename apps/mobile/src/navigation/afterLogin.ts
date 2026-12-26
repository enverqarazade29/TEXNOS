import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "./types";

export function navigateAfterLogin(
  navigation: NativeStackNavigationProp<RootStackParamList>,
  afterLogin?: "Checkout" | "Orders",
) {
  if (afterLogin === "Checkout") navigation.replace("Checkout");
  else if (afterLogin === "Orders") navigation.replace("Orders");
  else navigation.goBack();
}