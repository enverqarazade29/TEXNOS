import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { Platform, StyleSheet, View } from "react-native";
import { ExploreScreen } from "../screens/tabs/ExploreScreen";
import { SearchScreen } from "../screens/tabs/SearchScreen";
import { CartScreen } from "../screens/tabs/CartScreen";
import { ProfileScreen } from "../screens/tabs/ProfileScreen";
import { theme } from "../theme";
import type { MainTabParamList } from "./types";
import { useCart } from "../context/CartContext";

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabs() {
  const { count } = useCart();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
        options={{
          title: "Əsas",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon name={focused ? "home" : "home-outline"} color={color} size={size} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchScreen}
        options={{
          title: "Mağaza",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon name={focused ? "grid" : "grid-outline"} color={color} size={size} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: "Səbət",
          tabBarBadge: count > 0 ? count : undefined,
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon name={focused ? "bag-handle" : "bag-handle-outline"} color={color} size={size} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: "Profil",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon name={focused ? "person" : "person-outline"} color={color} size={size} focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function TabIcon({
  name,
  color,
  size,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  size: number;
  focused: boolean;
}) {
  return (
    <View style={focused ? styles.iconOn : undefined}>
      <Ionicons name={name} size={size} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: Platform.OS === "ios" ? 24 : 16,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#fff",
    borderTopWidth: 0,
    paddingBottom: 8,
    paddingTop: 8,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  iconOn: {
    backgroundColor: theme.colors.primaryLight,
    borderRadius: 16,
    padding: 4,
  },
});