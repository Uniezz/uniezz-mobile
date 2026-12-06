import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  View,
} from "react-native";
import PagerView, {
  type PagerViewOnPageSelectedEvent,
} from "react-native-pager-view";
import { StyleSheet } from "react-native-unistyles";
import { toast } from "sonner-native";
import { FaqPage, FaqProposalSheet } from "@/components/faq";
import {
  CoursesPage,
  CourseFormSheet,
  ProfessorsPage,
  StudyFilters,
} from "@/components/study";
import { useMyProfile } from "@/hooks";
import { ProfileButton } from "@/components/profile";
import {
  Icon,
  UICollapsingHeader,
  UIIconButton,
  UIPage,
  UISearchOverlay,
  UISubTabs,
} from "@/ui";
import { HEADER_COMPACT_OFFSET, MATERIAL_TABS } from "@/utils";

export default function StudyScreen() {
  const { t } = useTranslation();
  const { data: profile } = useMyProfile();
  // `search` is the text being typed; `query` is applied on submit and searches past papers
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [professorQuery, setProfessorQuery] = useState("");
  const [faqQuery, setFaqQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  // the selected page; the chips and a swipe both change it
  const [tabIndex, setTabIndex] = useState(0);
  // on the FAQ page, its own tabs: 0 published questions, 1 the student's proposals
  const [faqTabIndex, setFaqTabIndex] = useState(0);
  // the FAQ tabs are always laid out under the header (shown only on FAQ), so this is known before
  // the page opens and its list never jumps
  const [faqTabsHeight, setFaqTabsHeight] = useState(0);
  const isProfessors = tabIndex === 1;
  const isFaq = tabIndex === 2;
  // undefined until the student picks one, so their own university shows first; null means all universities
  const [chosenUniversityId, setChosenUniversityId] = useState<string | null>();
  const universityId =
    chosenUniversityId === undefined
      ? profile?.universityId
      : (chosenUniversityId ?? undefined);
  const searchPlaceholder =
    [t("app.searchCourses"), t("app.searchProfessors"), t("faq.search")][
      tabIndex
    ] ?? t("app.searchCourses");
  // the header floats over the pages; they start below it and turn it compact once scrolled
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const pagerRef = useRef<PagerView>(null);
  const createCourseRef = useRef<BottomSheetModal>(null);
  const proposalRef = useRef<BottomSheetModal>(null);
  const scrollOffsets = useRef<number[]>([0, 0, 0]);

  const handlePageScroll =
    (index: number) => (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offset = event.nativeEvent.contentOffset.y;
      scrollOffsets.current[index] = offset;
      if (index === tabIndex) {
        setIsHeaderCompact(offset > HEADER_COMPACT_OFFSET);
      }
    };
  const handleCoursesScroll = handlePageScroll(0);
  const handleProfessorsScroll = handlePageScroll(1);
  const handleFaqScroll = handlePageScroll(2);
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handleFaqTabsLayout = (event: LayoutChangeEvent) => {
    setFaqTabsHeight(event.nativeEvent.layout.height);
  };
  const handlePageSelected = (event: PagerViewOnPageSelectedEvent) => {
    const index = event.nativeEvent.position;
    setTabIndex(index);
    setIsHeaderCompact(
      (scrollOffsets.current[index] ?? 0) > HEADER_COMPACT_OFFSET,
    );
  };
  const handleTabPress = (index: number) => pagerRef.current?.setPage(index);
  const handleUniversityChange = (value: string | undefined) =>
    setChosenUniversityId(value ?? null);
  // the search field only exists while the keyboard is up; blurring it closes it, the query stays
  const handleSearchPress = () => setIsSearching(true);
  const handleSearchClose = () => setIsSearching(false);
  const handleSearchSubmit = () => {
    if (isProfessors) {
      setProfessorQuery(search.trim());
    } else if (isFaq) {
      setFaqQuery(search.trim());
    } else {
      setQuery(search.trim());
    }
    Keyboard.dismiss();
  };
  // a course lives in the student's study programme, so without one the sheet can't be filled in
  // "+" adds a course, or on the FAQ page proposes a question
  const handleAddPress = () => {
    if (isFaq) {
      proposalRef.current?.present();
      return;
    }
    if (!profile?.programmes?.length) {
      toast.error(t("study.noProgrammeTitle"), {
        description: t("study.noProgrammeDescription"),
      });
      return;
    }
    createCourseRef.current?.present();
  };

  // professors are added with their courses, so their page has no "+"; FAQ isn't per university
  const headerActions = (
    <>
      {isProfessors ? null : (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={isFaq ? t("faq.propose") : t("study.addCourse")}
          disabled={!profile}
          onPress={handleAddPress}
        >
          <Icon name="plus" size={20} />
        </UIIconButton>
      )}
      <UIIconButton
        accessibilityRole="button"
        accessibilityLabel={searchPlaceholder}
        onPress={handleSearchPress}
      >
        <Icon name="search" size={20} />
      </UIIconButton>
      {isFaq ? null : (
        <StudyFilters
          universityId={universityId}
          onUniversityChange={handleUniversityChange}
        />
      )}
      <ProfileButton />
    </>
  );

  return (
    <UIPage>
      <UICollapsingHeader
        title={t("tabs.exams")}
        isCompact={isHeaderCompact}
        actions={headerActions}
        onLayout={handleHeaderLayout}
        isAccessoryShown={isFaq}
        accessory={
          <View style={styles.faqTabs} onLayout={handleFaqTabsLayout}>
            <UISubTabs
              items={[t("faq.allQuestions"), t("faq.myProposals")]}
              selectedItemIndex={faqTabIndex}
              onPress={setFaqTabIndex}
            />
          </View>
        }
      >
        <UISubTabs
          items={MATERIAL_TABS.map(([, label]) => t(label))}
          selectedItemIndex={tabIndex}
          onPress={handleTabPress}
        />
      </UICollapsingHeader>
      {/* page order follows MATERIAL_TABS */}
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={0}
        onPageSelected={handlePageSelected}
      >
        <View key="reviews" style={styles.pager}>
          <CoursesPage
            query={query}
            universityId={universityId}
            headerHeight={headerHeight}
            onScroll={handleCoursesScroll}
          />
        </View>
        <View key="professors" style={styles.pager}>
          <ProfessorsPage
            universityId={universityId}
            query={professorQuery}
            headerHeight={headerHeight}
            onScroll={handleProfessorsScroll}
          />
        </View>
        <View key="faq" style={styles.pager}>
          <FaqPage
            tabIndex={faqTabIndex}
            query={faqQuery}
            headerHeight={headerHeight + faqTabsHeight}
            onScroll={handleFaqScroll}
          />
        </View>
      </PagerView>
      <UISearchOverlay
        isOpen={isSearching}
        value={search}
        onChangeText={setSearch}
        onSubmit={handleSearchSubmit}
        onClose={handleSearchClose}
        placeholder={searchPlaceholder}
        submitLabel={t("topbar.search")}
      />
      {profile ? <CourseFormSheet ref={createCourseRef} /> : null}
      <FaqProposalSheet ref={proposalRef} />
    </UIPage>
  );
}

const styles = StyleSheet.create((theme) => ({
  pager: { flex: 1 },
  // apart from the study tabs above, so the two underlines don't read as one row
  faqTabs: { paddingTop: theme.vs(14) },
}));
