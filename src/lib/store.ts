"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SessionUser } from "@/lib/types";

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

  /** Usuário autenticado (sessão real na tabela users) */
  user: SessionUser | null;
  setUser: (user: SessionUser | null) => void;

  selectedCourtId: string | null;
  selectCourt: (id: string | null) => void;

  bookingDate: string;
  setBookingDate: (date: string) => void;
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

      user: null,
      setUser: (user) => set({ user }),

      selectedCourtId: null,
      selectCourt: (selectedCourtId) => set({ selectedCourtId }),

      bookingDate: "",
      setBookingDate: (bookingDate) => set({ bookingDate }),
    }),
    {
      name: "rgta-app",
      partialize: (state) => ({
        user: state.user,
        userView: state.userView,
      }),
    }
  )
);
