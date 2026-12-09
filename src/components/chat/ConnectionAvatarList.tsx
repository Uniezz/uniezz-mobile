import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import type { Connection } from "@/@types";
import {
  useConnections,
  useDeleteConnection,
  useOpenDirectChat,
} from "@/hooks";
import { ConnectionAvatar } from "./ConnectionAvatar";
import { UIAlert } from "@/ui";
import { CONNECTION_AVATAR_SIZE, CONNECTION_MATCH_WIDTH } from "@/utils";

// a tap opens the direct conversation with the match
export function ConnectionAvatarList() {
  const { t } = useTranslation();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useConnections();
  const {
    mutateAsync: removeConnection,
    isPending: isRemoving,
    variables: removingId,
  } = useDeleteConnection();
  const { openChat, openingUserId } = useOpenDirectChat();
  const connections = data?.pages.flatMap((page) => page.items ?? []) ?? [];

  if (connections.length === 0) return null;

  const handleEndReached = () => {
    if (hasNextPage && !isFetchingNextPage) return fetchNextPage();
  };
  const handleOpen = (connection: Connection) =>
    openChat(connection.profile.id);
  const handleRemove = (connection: Connection) =>
    !isRemoving &&
    UIAlert.show(
      t("connections.removeTitle"),
      t("connections.removeDescription"),
      [
        { text: t("postComposer.cancel"), style: "cancel" },
        {
          text: t("app.remove"),
          style: "destructive",
          onPress: () =>
            removeConnection(connection.id).catch(() =>
              toast.error(t("apiState.error")),
            ),
        },
      ],
    );

  return (
    <View style={styles.section}>
      {/* a plain FlatList: it sizes to its matches, where a horizontal FlashList clipped them */}
      <FlatList
        horizontal
        data={connections}
        keyExtractor={(connection) => connection.id}
        showsHorizontalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.content}
        onEndReached={handleEndReached}
        renderItem={({ item: connection }) => (
          <ConnectionAvatar
            connection={connection}
            onOpen={handleOpen}
            onRemove={handleRemove}
            isBusy={
              connection.profile.id === openingUserId ||
              (isRemoving && connection.id === removingId)
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: { gap: theme.vs(8) },
  list: { marginHorizontal: -theme.s(16) },
  content: {
    paddingHorizontal:
      theme.s(16) -
      (theme.s(CONNECTION_MATCH_WIDTH) - theme.vs(CONNECTION_AVATAR_SIZE)) / 2,
  },
}));
