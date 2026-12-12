import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import type {
  MaterialTab,
  SearchFormValues,
  StudyFilterValues,
} from "@/@types";
import { GuestSignInButton } from "@/components/auth";
import { FaqPage, FaqProposalSheet } from "@/components/faq";
import { DormsPage } from "@/components/housing";
import {
  CoursesPage,
  CourseFormSheet,
  ProfessorsPage,
  StudyFilters,
} from "@/components/study";
import { useSession } from "@/contexts";
import { useStudentGate, useMyProfile } from "@/hooks";
import { listSearchSchema } from "@/schemas";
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
  const { isGuest } = useSession();
  const studentGate = useStudentGate();
  // the form holds the text being typed; each page applies its own query on submit
  const {
    control: searchControl,
    handleSubmit: handleSearchFormSubmit,
    reset: resetSearch,
  } = useForm<SearchFormValues>({
    resolver: zodResolver(listSearchSchema),
    defaultValues: { search: "" },
  });
  const [query, setQuery] = useState("");
  const [professorQuery, setProfessorQuery] = useState("");
  const [faqQuery, setFaqQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  // the selected page; the chips and a swipe both change it
  const [tabIndex, setTabIndex] = useState(0);
  // pages follow MATERIAL_TABS; each is known by its key, not its position
  const tab = MATERIAL_TABS[tabIndex]?.[0];
  const pageIndex = (key: MaterialTab) =>
    MATERIAL_TABS.findIndex(([value]) => value === key);
  const isProfessors = tab === "professors";
  const isFaq = tab === "faq";
  const isDorms = tab === "dorms";
  // undefined until the student picks one, so their own university shows first; null means all universities
  const [chosenUniversityId, setChosenUniversityId] = useState<string | null>();
  const universityId =
    chosenUniversityId === undefined
      ? profile?.universityId
      : (chosenUniversityId ?? undefined);
  const [facultyId, setFacultyId] = useState<string>();
  // the sheet edits a copy; the lists refetch only once it closes
  const {
    control: filtersControl,
    reset: resetFilters,
    handleSubmit: handleFiltersSubmit,
  } = useForm<StudyFilterValues>();
  const searchPlaceholder = isProfessors
    ? t("app.searchProfessors")
    : isFaq
      ? t("faq.search")
      : t("app.searchCourses");
  // the header floats over the pages; they start below it and turn it compact once scrolled
  const [headerHeight, setHeaderHeight] = useState(0);
  const [isHeaderCompact, setIsHeaderCompact] = useState(false);
  const pagerRef = useRef<PagerView>(null);
  const createCourseRef = useRef<BottomSheetModal>(null);
  const proposalRef = useRef<BottomSheetModal>(null);
  const scrollOffsets = useRef<number[]>(MATERIAL_TABS.map(() => 0));

  const handlePageScroll =
    (index: number) => (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offset = event.nativeEvent.contentOffset.y;
      scrollOffsets.current[index] = offset;
      if (index === tabIndex) {
        setIsHeaderCompact(offset > HEADER_COMPACT_OFFSET);
      }
    };
  const handleCoursesScroll = handlePageScroll(pageIndex("reviews"));
  const handleProfessorsScroll = handlePageScroll(pageIndex("professors"));
  const handleFaqScroll = handlePageScroll(pageIndex("faq"));
  const handleDormsScroll = handlePageScroll(pageIndex("dorms"));
  const handleHeaderLayout = (event: LayoutChangeEvent) => {
    setHeaderHeight(event.nativeEvent.layout.height);
  };
  const handlePageSelected = (event: PagerViewOnPageSelectedEvent) => {
    const index = event.nativeEvent.position;
    setTabIndex(index);
    setIsHeaderCompact(
      (scrollOffsets.current[index] ?? 0) > HEADER_COMPACT_OFFSET,
    );
  };
  const handleTabPress = (index: number) => pagerRef.current?.setPage(index);
  const handleFiltersOpen = () =>
    resetFilters({
      universityId: universityId ?? null,
      facultyId: facultyId ?? null,
    });
  const handleFiltersClose = handleFiltersSubmit((values) => {
    setChosenUniversityId(values.universityId);
    setFacultyId(values.facultyId ?? undefined);
  });
  // the search field only exists while the keyboard is up; blurring it closes it, the query stays
  // the field opens with this page's own query, not the text typed on another page
  const handleSearchPress = () => {
    resetSearch({
      search: isProfessors ? professorQuery : isFaq ? faqQuery : query,
    });
    setIsSearching(true);
  };
  const handleSearchClose = () => setIsSearching(false);
  const handleSearchSubmit = handleSearchFormSubmit(
    ({ search }) => {
      if (isProfessors) {
        setProfessorQuery(search.trim());
      } else if (isFaq) {
        setFaqQuery(search.trim());
      } else {
        setQuery(search.trim());
      }
      Keyboard.dismiss();
    },
    // the API matches only words of 3+ letters; the overlay stays open to fix the text
    ({ search: field }) => {
      if (field?.message) toast.error(t(field.message));
    },
  );
  // a course lives in the student's study programme, so without one the sheet can't be filled in
  // "+" adds a course, or on the FAQ page proposes a question
  const handleAddPress = () => {
    if (studentGate(isFaq ? "guest.reasonFaq" : "guest.reasonCourse")) return;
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

  // professors are added with their courses and dorms by moderators, so their pages have no "+"; FAQ
  // isn't per university; dorms have no search, the list is short and sorted by name
  const headerActions = (
    <>
      {isProfessors || isDorms ? null : (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={isFaq ? t("faq.propose") : t("study.addCourse")}
          disabled={!profile && !isGuest}
          onPress={handleAddPress}
        >
          <Icon name="plus" size={20} />
        </UIIconButton>
      )}
      {isDorms ? null : (
        <UIIconButton
          accessibilityRole="button"
          accessibilityLabel={searchPlaceholder}
          onPress={handleSearchPress}
        >
          <Icon name="search" size={20} />
        </UIIconButton>
      )}
      {isFaq ? null : (
        <StudyFilters
          control={filtersControl}
          onOpen={handleFiltersOpen}
          onClose={handleFiltersClose}
          hasFaculty={!isProfessors && !isDorms}
        />
      )}
      {isGuest ? <GuestSignInButton /> : <ProfileButton />}
    </>
  );

  return (
    <UIPage>
      <UICollapsingHeader
        title={t("tabs.exams")}
        isCompact={isHeaderCompact}
        actions={headerActions}
        onLayout={handleHeaderLayout}
      >
        <UISubTabs
          items={MATERIAL_TABS.map(([, label]) => t(label))}
          selectedItemIndex={tabIndex}
          onPress={handleTabPress}
          // four tabs, with long Polish labels, do not share one row's width
          layout="scroll"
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
            facultyId={facultyId}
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
        <View key="dorms" style={styles.pager}>
          <DormsPage
            universityId={universityId}
            headerHeight={headerHeight}
            onScroll={handleDormsScroll}
          />
        </View>
        <View key="faq" style={styles.pager}>
          <FaqPage
            query={faqQuery}
            headerHeight={headerHeight}
            onScroll={handleFaqScroll}
          />
        </View>
      </PagerView>
      <Controller
        control={searchControl}
        name="search"
        render={({ field: { value, onChange } }) => (
          <UISearchOverlay
            isOpen={isSearching}
            value={value}
            onChangeText={onChange}
            onSubmit={handleSearchSubmit}
            onClose={handleSearchClose}
            placeholder={searchPlaceholder}
            submitLabel={t("topbar.search")}
          />
        )}
      />
      {profile ? <CourseFormSheet ref={createCourseRef} /> : null}
      <FaqProposalSheet ref={proposalRef} />
    </UIPage>
  );
}

const styles = StyleSheet.create({
  pager: { flex: 1 },
});
