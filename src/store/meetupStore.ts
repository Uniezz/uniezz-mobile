import { create } from "zustand";

// the meetup whose card is open on the map, or none; set from the map and from a push (openMeetup)
export const useMeetupStore = create<{
  id: string | null;
  /** opened from the push that the request was accepted: the card says so */
  isAccepted: boolean;
}>(() => ({ id: null, isAccepted: false }));

export const showMeetup = (id: string, isAccepted = false) =>
  useMeetupStore.setState({ id, isAccepted });
export const closeMeetup = () =>
  useMeetupStore.setState({ id: null, isAccepted: false });
