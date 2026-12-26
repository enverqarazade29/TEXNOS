export const theme = {
  colors: {
    bg: "#FFFFFF",
    bgSoft: "#F3F4F6",
    surface: "#FFFFFF",
    text: "#171717",
    textMuted: "#6B7280",
    primary: "#F97316",
    primaryLight: "#FFF7ED",
    primaryDark: "#EA580C",
    accent: "#F97316",
    success: "#16A34A",
    border: "#E5E7EB",
    danger: "#EF4444",
    star: "#FBBF24",
    promo: "#F97316",
  },
  radius: { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 },
  shadow: {
    card: {
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    soft: {
      shadowColor: "#F97316",
      shadowOpacity: 0.15,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
  },
} as const;

export function fakeKcal(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i) * 17) % 280;
  return 220 + h;
}