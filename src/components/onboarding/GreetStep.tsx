import { useTranslation } from "react-i18next";
import { useChatSuggestions } from "@/hooks";
import { UIEmpty, UIQueryError, UISkeletonRow } from "@/ui";
import { isActiveChatStudent, SUGGESTED_STUDENT_COUNT } from "@/utils";
import { GreetCarousel } from "./GreetCarousel";

type GreetStepProps = {
  /** a card opens the student's profile; off in onboarding, which has no way out before it ends */
  hasProfileLinks?: boolean;
};

// onboarding's last step for a verified student, and the page a launch opens (src/app/greet.tsx): five
// random students, each with a message of their own, one tap from being sent
export const GreetStep = ({ hasProfileLinks = false }: GreetStepProps) => {
  const { t } = useTranslation();
  const {
    data: { items } = { items: [] },
    isPending,
    isError,
    refetch,
  } = useChatSuggestions();

  if (isPending) return <UISkeletonRow count={SUGGESTED_STUDENT_COUNT} />;
  if (isError)
    return <UIQueryError message={t("apiState.error")} onRetry={refetch} />;

  const students = items?.filter(isActiveChatStudent) ?? [];
  if (!students.length) return <UIEmpty message={t("students.noResults")} />;

  return (
    <GreetCarousel students={students} hasProfileLinks={hasProfileLinks} />
  );
};
