import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { createRef } from "react";
import { Keyboard } from "react-native";
import { create } from "zustand";

// GuestSignInSheet, mounted once at the root, and what signing in unlocks where the guest tapped
export const guestSheetRef = createRef<BottomSheetModal>();
export const useGuestSheetStore = create<{ reasonKey: string }>(() => ({
  reasonKey: "",
}));

// opens the sheet from anywhere a guest taps a student's action, e.g. showGuestSheet("guest.reasonReview")
export const showGuestSheet = (reasonKey: string) => {
  useGuestSheetStore.setState({ reasonKey });
  // sent from a form, the sheet would open under the keyboard
  Keyboard.dismiss();
  guestSheetRef.current?.present();
};
