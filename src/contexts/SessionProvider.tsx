import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { IssuedSession } from "@/@types";
import { api, setApiAccessToken } from "@/api";
import { useQueryClient } from "@tanstack/react-query";
import { usePostHog } from "posthog-react-native";
import { captureAction } from "@/utils";
import { useRequestNotificationPermission } from "@/hooks/useNotifications";
import {
  deleteStoredSession,
  loadStoredSession,
  queryPersister,
  showVerifySheet,
  storeSession,
  useChatDraftStore,
} from "@/store";

type SessionContextValue = {
  session: IssuedSession | null;
  /** browsing the Nauka tab read-only without signing in */
  isGuest: boolean;
  startGuest: () => void;
  isLoading: boolean;
  saveSession: (session: IssuedSession) => Promise<void>;
  clearSession: () => Promise<void>;
};

export const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const posthog = usePostHog();
  const { mutate: requestNotifications } = useRequestNotificationPermission();
  const [session, setSession] = useState<IssuedSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // shortcut: kept in memory only, so a restart shows the sign-in screen again; persist it if guests ask
  const [isGuest, setIsGuest] = useState(false);
  const startGuest = useCallback(() => setIsGuest(true), []);

  useEffect(() => {
    let isMounted = true;

    loadStoredSession()
      .catch(() => null)
      .then((storedSession) => {
        if (!isMounted) {
          return;
        }

        setSession(storedSession);
        setApiAccessToken(storedSession?.token ?? null);
        setIsLoading(false);
        if (!storedSession) return;
        // a student never asked gets the prompt; an allowed device re-registers its token, as Expo may
        // replace it; a refused one stays silent
        requestNotifications();
      });

    return () => {
      isMounted = false;
    };
  }, [requestNotifications]);

  const saveSession = useCallback(
    async (nextSession: IssuedSession) => {
      captureAction(posthog, "session_save", "attempted");
      try {
        await storeSession(nextSession);
        setSession(nextSession);
        setIsGuest(false);
        setApiAccessToken(nextSession.token);
        captureAction(posthog, "session_save", "succeeded");
      } catch (error) {
        captureAction(posthog, "session_save", "failed");
        throw error;
      }
    },
    [posthog],
  );

  const clearSession = useCallback(async () => {
    captureAction(posthog, "session_clear", "attempted");
    setApiAccessToken(null);
    setSession(null);
    setIsGuest(false);
    queryClient.clear();
    queryPersister.removeClient();
    useChatDraftStore.getState().clearDrafts();
    try {
      await deleteStoredSession();
      captureAction(posthog, "session_clear", "succeeded");
    } catch (error) {
      captureAction(posthog, "session_clear", "failed");
      throw error;
    } finally {
      try {
        posthog.reset();
      } catch {
        // Analytics must not mask a session storage failure.
      }
    }
  }, [queryClient, posthog]);

  useEffect(() => {
    if (!session?.token) return;
    const token = session.token;
    const middleware = {
      async onResponse({
        request,
        response,
        schemaPath,
      }: {
        request: Request;
        response: Response;
        schemaPath: string;
      }) {
        if (request.headers.get("Authorization") !== `Bearer ${token}`) return;
        // verifying with an email code answers 401 for an expired code, as the code login does
        if (response.status === 401 && schemaPath !== "/auth/me/otp") {
          return clearSession();
        }
        // a write a Google/Apple account may not make yet: the gates missed it, so ask to verify here
        if (response.status === 403) {
          const body: unknown = await response
            .clone()
            .json()
            .catch(() => null);
          if (
            body &&
            typeof body === "object" &&
            "error" in body &&
            body.error === "not_verified"
          ) {
            showVerifySheet();
          }
        }
      },
    };
    api.use(middleware);
    return () => api.eject(middleware);
  }, [session?.token, clearSession]);

  return (
    <SessionContext.Provider
      value={{
        session,
        isGuest,
        startGuest,
        isLoading,
        saveSession,
        clearSession,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used inside SessionProvider.");
  }

  return context;
}
