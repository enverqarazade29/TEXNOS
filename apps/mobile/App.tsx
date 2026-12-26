import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { registerPushToken } from "./src/push";
import { MainTabs } from "./src/navigation/MainTabs";
import { MenuScreen } from "./src/screens/MenuScreen";
import { CheckoutScreen } from "./src/screens/CheckoutScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { RegisterScreen } from "./src/screens/RegisterScreen";
import { OrdersScreen } from "./src/screens/OrdersScreen";
import { OrderDetailScreen } from "./src/screens/OrderDetailScreen";
import { DishDetailScreen } from "./src/screens/DishDetailScreen";
import { FavoritesProvider } from "./src/context/FavoritesContext";
import type { RootStackParamList } from "./src/navigation/types";
import { theme } from "./src/theme";
import { CartProvider } from "./src/context/CartContext";
import { AuthProvider, useAuth } from "./src/context/AuthContext";

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: theme.colors.bg,
    card: theme.colors.surface,
    text: theme.colors.text,
    primary: theme.colors.primary,
    border: theme.colors.border,
  },
};

function RootNav() {
  const { isLoggedIn } = useAuth();

  useEffect(() => {
    if (isLoggedIn) registerPushToken().catch(() => {});
  }, [isLoggedIn]);

  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: theme.colors.text,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: theme.colors.bg },
        contentStyle: { backgroundColor: theme.colors.bg },
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="Menu" component={MenuScreen} options={{ title: "Menyu" }} />
      <Stack.Screen name="DishDetail" component={DishDetailScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: "Sifarişi tamamla" }} />
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ title: "Daxil ol", presentation: "modal" }}
      />
      <Stack.Screen name="Register" component={RegisterScreen} options={{ title: "Qeydiyyat" }} />
      <Stack.Screen name="Orders" component={OrdersScreen} options={{ title: "Sifarişlərim" }} />
      <Stack.Screen name="OrderDetail" component={OrderDetailScreen} options={{ title: "İzləmə" }} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <FavoritesProvider>
          <CartProvider>
            <NavigationContainer theme={navTheme}>
              <StatusBar style="dark" />
              <RootNav />
            </NavigationContainer>
          </CartProvider>
        </FavoritesProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}