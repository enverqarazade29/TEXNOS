import type { NavigatorScreenParams } from "@react-navigation/native";
import type { MenuItem } from "../api/client";

export type MainTabParamList = {
  Explore: undefined;
  Search: undefined;
  Cart: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Menu: { restaurantId: string; name: string };
  DishDetail: {
    restaurantId: string;
    restaurantName: string;
    item: MenuItem;
    rating?: number | null;
  };
  Checkout: undefined;
  Login: { afterLogin?: "Checkout" | "Orders" } | undefined;
  Register: undefined;
  Orders: undefined;
  OrderDetail: { orderId: string };
};