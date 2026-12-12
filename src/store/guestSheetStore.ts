import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { createRef } from "react";
import { Keyboard } from "react-native";
import { create } from "zustand";

// GuestSignInSheet, mounted once at the root: what signing in (a guest) or verifying (an unverified
// student) unlocks where they tapped
export const guestSheetRef = createRef<BottomSheetModal>();
export const useGuestSheetStore = create<{
  reasonKey: string;
  mode: "guest" | "verify";
}>(() => ({
  reasonKey: "",
  mode: "guest",
}));

const presentSheet = () => {
  // sent from a form, the sheet would open under the keyboard
  Keyboard.dismiss();
  guestSheetRef.current?.present();
};

// opens the sheet from anywhere a guest taps a student's action, e.g. showGuestSheet("guest.reasonReview")
export const showGuestSheet = (reasonKey: string) => {
  useGuestSheetStore.setState({ reasonKey, mode: "guest" });
  presentSheet();
};

// the same sheet for an unverified student (Google/Apple account): "Verify you are a student to do this",
// or what else verifying brings, e.g. showVerifySheet("verify.tickReason")
export const showVerifySheet = (reasonKey = "verify.sheetReason") => {
  useGuestSheetStore.setState({ reasonKey, mode: "verify" });
  presentSheet();
};
