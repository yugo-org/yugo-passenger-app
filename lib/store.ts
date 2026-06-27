import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface User {
  id: string;
  name: string;
  phone: string;
  email: string;
  balance: number;
  fareType: "Student" | "Regular" | "Senior";
  totalTrips: number;
  totalSpent: number;
  totalDistance: number;
  avatar: {
    initials: string;
    backgroundColor: string;
  };
}

interface Trip {
  isActive: boolean;
  busNumber?: string;
  token?: string;
  startTime?: number;
}

interface AppStore {
  user: User | null;
  currentTrip: Trip;
  isAuthenticated: boolean;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
  startTrip: (busNumber: string) => void;
  endTrip: () => void;
  topUpBalance: (amount: number) => void;
  loadState: () => Promise<void>;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      user: null,
      currentTrip: { isActive: false },
      isAuthenticated: false,

      setUser: (user: User) => set({ user, isAuthenticated: true }),

      logout: async () => {
        set({ user: null, isAuthenticated: false, currentTrip: { isActive: false } });
      },

      startTrip: (busNumber: string) =>
        set((state) => ({
          currentTrip: {
            isActive: true,
            busNumber,
            token: `TOKEN_${Date.now()}`,
            startTime: Date.now(),
          },
        })),

      endTrip: () =>
        set((state) => {
          if (state.user && state.currentTrip.isActive) {
            return {
              user: {
                ...state.user,
                balance: state.user.balance - 25,
                totalTrips: state.user.totalTrips + 1,
                totalSpent: state.user.totalSpent + 25,
              },
              currentTrip: { isActive: false },
            };
          }
          return { currentTrip: { isActive: false } };
        }),

      topUpBalance: (amount: number) =>
        set((state) => {
          if (state.user) {
            return {
              user: {
                ...state.user,
                balance: state.user.balance + amount,
              },
            };
          }
          return state;
        }),

      loadState: async () => {
        // Initialize with mock user if not authenticated
        set({
          user: {
            id: "user_123",
            name: "Ramesh Kumar",
            phone: "+977-9841234567",
            email: "ramesh@example.com",
            balance: 1250,
            fareType: "Student",
            totalTrips: 42,
            totalSpent: 1050,
            totalDistance: 156,
            avatar: {
              initials: "RK",
              backgroundColor: "#7C3AED",
            },
          },
          isAuthenticated: true,
        });
      },
    }),
    {
      name: "yugo-app-store",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
