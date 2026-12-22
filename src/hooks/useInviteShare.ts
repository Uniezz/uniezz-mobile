import * as Clipboard from "expo-clipboard";
import { useTranslation } from "react-i18next";
import { Platform, Share } from "react-native";
import { toast } from "sonner-native";
import { inviteUrl } from "@/utils";
import { useMyInviteCode } from "./useRewards";

// the student's invite code with its two actions: share the link and copy the code
export const useInviteShare = () => {
  const { t } = useTranslation();
  const { data: invite, isPending, isError, refetch } = useMyInviteCode();

  const share = () => {
    if (!invite) return;
    const link = inviteUrl(invite.code);
    // iOS gets the link as its own item, so the share sheet and messengers build the preview card from it;
    // Android shares one text, and the messenger previews the link inside it
    return Share.share(
      Platform.OS === "ios"
        ? { message: t("rewards.invitePitch"), url: link }
        : {
            message: t("rewards.inviteMessage", { link }),
            title: t("rewards.inviteFriends"),
          },
    );
  };
  const copy = () => {
    if (!invite) return;
    return Clipboard.setStringAsync(invite.code).then(() =>
      toast.success(t("chat.copied")),
    );
  };

  return { invite, isPending, isError, refetch, share, copy };
};
