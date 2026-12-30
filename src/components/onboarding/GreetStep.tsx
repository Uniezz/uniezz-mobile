import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import { StudentRow } from "@/components/meet/StudentRow";
import {
  useChatConversations,
  useChatSuggestions,
  useCreateChatRequest,
} from "@/hooks";
import {
  Icon,
  UIEmpty,
  UIIconButton,
  UIQueryError,
  UISkeletonRow,
  UIText,
} from "@/ui";
import {
  apiErrorKey,
  authorName,
  isActiveChatStudent,
  SUGGESTED_STUDENT_COUNT,
} from "@/utils";

type GreetStepProps = {
  /** a row opens the student's profile; off in onboarding, which has no way out before it ends */
  hasProfileLinks?: boolean;
};

// onboarding's last step for a verified student, and the page a launch opens (src/app/greet.tsx): five random students, each with a message of their own, one tap
// from being sent. The tick comes from the chat list, so it stays after going a step back
export const GreetStep = ({ hasProfileLinks = false }: GreetStepProps) => {
  const { t } = useTranslation();
  const {
    data: { items } = { items: [] },
    isPending,
    isError,
    refetch,
  } = useChatSuggestions();
  const { data: chats } = useChatConversations("", "direct");
  const { createRequest, sendingTo } = useCreateChatRequest();
  const writtenIds = chats?.pages.flatMap((page) =>
    (page.items ?? []).map(({ peer }) => peer?.id),
  );

  const handleSendPress = async (id: string, message: string) => {
    try {
      await createRequest(id, message);
    } catch (error) {
      toast.error(t(apiErrorKey(error)));
    }
  };

  if (isPending) return <UISkeletonRow count={SUGGESTED_STUDENT_COUNT} />;
  if (isError)
    return <UIQueryError message={t("apiState.error")} onRetry={refetch} />;

  const students = items?.filter(isActiveChatStudent) ?? [];
  if (!students.length) return <UIEmpty message={t("students.noResults")} />;

  return students.map((student, index) => {
    const message = t(`onboarding.greet.messages.${index}`);
    const isWritten = writtenIds?.includes(student.id) ?? false;
    return (
      <View key={student.id}>
        {/* without a link the row is only a picture: the button reads the name out */}
        <View
          pointerEvents={hasProfileLinks ? "auto" : "none"}
          accessibilityElementsHidden={!hasProfileLinks}
          importantForAccessibility={
            hasProfileLinks ? "auto" : "no-hide-descendants"
          }
        >
          <StudentRow student={student} />
        </View>
        <View style={styles.message}>
          <UIText size="sm" style={styles.text}>
            {message}
          </UIText>
          <UIIconButton
            size="sm"
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${t("app.message")}, ${authorName(student) || t("apiState.student")}`}
            accessibilityState={{ checked: isWritten }}
            loading={sendingTo === student.id}
            disabled={sendingTo !== undefined || isWritten}
            onPress={() => handleSendPress(student.id, message)}
          >
            <Icon name={isWritten ? "check" : "send"} size={18} />
          </UIIconButton>
        </View>
      </View>
    );
  });
};

const styles = StyleSheet.create((theme) => ({
  message: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.s(8),
    paddingLeft: theme.s(14),
    paddingRight: theme.s(6),
    paddingVertical: theme.vs(6),
    borderRadius: theme.vs(16),
    backgroundColor: theme.colors.white10,
  },
  text: { flex: 1 },
}));
