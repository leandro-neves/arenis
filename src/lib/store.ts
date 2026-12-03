"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Profile } from "@/lib/types";

export type AppMode = "user" | "admin";
export type UserView = "home" | "bookings" | "profile";
export type AdminView = "dashboard" | "reservations" | "courts" | "settings";

interface AppState {
  mode: AppMode;
  setMode: (mode: AppMode) => void;

  userView: UserView;
  setUserView: (view: UserView) => void;

  adminView: AdminView;
  setAdminView: (view: AdminView) => void;

  adminPin: string | null; // session PIN (persisted for demo convenience)
  setAdminPin: (pin: string | null) => void;

  selectedCourtId: string | null;
  selectCourt: (id: string | null) => void;

  bookingDate: string;
  setBookingDate: (date: string) => void;

  profile: Profile | null;
  setProfile: (profile: Profile | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      mode: "user",
      setMode: (mode) => set({ mode }),

      userView: "home",
      setUserView: (userView) => set({ userView }),

      adminView: "dashboard",
      setAdminView: (adminView) => set({ adminView }),

      adminPin: null,
      setAdminPin: (adminPin) => set({ adminPin }),

      selectedCourtId: null,
      selectCourt: (selectedCourtId) => set({ selectedCourtId }),

      bookingDate: "",
      setBookingDate: (bookingDate) => set({ bookingDate }),

      profile: null,
      setProfile: (profile) => set({ profile }),
    }),
    {
      name: "quadra-app",
      partialize: (state) => ({
        profile: state.profile,
        adminPin: state.adminPin,
        userView: state.userView,
      }),
    }
  )
);
