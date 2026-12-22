import { useEffect } from "react";
import { useRouter } from "expo-router";
import { useSession } from "@/contexts";
import { UIPage } from "@/ui";

// the first route: sends the student on once the session is known, under the splash overlay of the root layout
export default function LoadingScreen() {
  const router = useRouter();
  const { session, isLoading } = useSession();

  useEffect(() => {
    if (!isLoading) {
      // onboarding sends a student who finished or skipped it straight on to the feed, so one closed
      // halfway through opens on it again
      router.replace(session ? "/onboarding" : "/(auth)");
    }
  }, [isLoading, router, session]);

  return <UIPage />;
}
