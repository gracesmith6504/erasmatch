import React, { useState, useEffect, useMemo, useRef } from "react";
import { Profile } from "@/types";
import { useStudentsData } from "@/hooks/useStudentsData";
import { useProfiles } from "@/hooks/useProfiles";
import StudentLoadingSkeleton from "@/components/student/StudentLoadingSkeleton";
import StudentFilters from "@/components/student/StudentFilters";
import StudentCardGrid from "@/components/student/StudentCardGrid";
import CitiesView from "@/components/student/CitiesView";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Users, MapPin, GraduationCap } from "lucide-react";
import { isPastSeasonLabel, isPastSemester } from "@/lib/semesterParsing";
import { useLocation, Link } from "react-router-dom";
import { WelcomeBanner } from "@/components/WelcomeBanner";
import { ESimRecommendation } from "@/components/esim/ESimRecommendation";
import { FlatmateHousingCard, flatmateCardDismissed } from "@/components/flatmates/FlatmateHousingCard";
import { daysUntil } from "@/lib/airalo";
import { useOnboardingBanner } from "@/hooks/useOnboardingBanner";
import PeopleToMeet from "@/components/student/PeopleToMeet";
import { compareFiltered, compareDefault } from "@/lib/studentOrdering";
import { SEO } from "@/components/SEO";
import { useAuth } from "@/contexts/auth/useAuth";

type StudentsProps = {
  currentUserId: string | null;
};

const Students = ({ currentUserId }: StudentsProps) => {
  const { data: profiles = [], isLoading: profilesLoading } = useProfiles();
  const location = useLocation();

  // Read URL query params for initial filters
  const urlParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const { currentUserProfile } = useAuth();
  const urlCity = urlParams.get("city") || currentUserProfile?.city || undefined;
  const urlUniversity = urlParams.get("university") || undefined;
  const urlSeason = urlParams.get("season") || undefined;
  const urlOverlap = urlParams.get("overlap") === "1";

  const {
    universityFilter,
    setUniversityFilter,
    cityFilter,
    setCityFilter,
    personalityTagsFilter,
    setPersonalityTagsFilter,
    seasonFilter,
    setSeasonFilter,
    overlapOnly,
    setOverlapOnly,
    myWindowLabel,
    uniqueUniversities,
    uniqueCities,
    seasonOptions,
    filteredProfiles,
    featuredProfiles,
    universityCityMap,
    universityCountryMap,
    loading,
    resetFilters
  } = useStudentsData(profiles, currentUserId, {
    city: urlCity,
    university: urlUniversity,
    season: urlSeason,
    overlap: urlOverlap,
  });


  const [activeTab, setActiveTab] = useState<"list" | "cities">("list");
  const [peopleDismissed] = useState(false);
  const { showBanner, cityName, hasAvatar } = useOnboardingBanner(currentUserId);

  const fromOnboarding = urlParams.get("from") === "onboarding";
  const hasUrlTierSort = Boolean(urlCity);
  const [showFullRecommendations, setShowFullRecommendations] = useState(fromOnboarding);
  const handleShowAll = () => {
    setShowFullRecommendations(false);
    setTimeout(() => {
      document.getElementById("student-grid")?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  };
  const currentProfile = profiles.find(p => p.id === currentUserId);
  const showPeopleToMeet = !!currentProfile && !!currentUserId && (
    fromOnboarding || (!!currentProfile.city && !!currentProfile.university)
  );
  
  // Store onboarding completion info when coming from onboarding
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("from") === "onboarding") {
      sessionStorage.setItem("justCompletedOnboarding", "true");
      
      // Find user city from profiles
      const userProfile = profiles.find(p => p.id === currentUserId);
      if (userProfile?.city) {
        sessionStorage.setItem("userCity", userProfile.city);
      }
    }
    // No scroll here: ScrollToTop handles new pages, and scrolling on every URL
    // change sent people back to the top whenever a filter or "See everyone" changed it.
  }, [location, profiles, currentUserId]);

  // /students?view=been (from the homepage "already been" section): start on people who've done it.
  const viewApplied = useRef(false);
  useEffect(() => {
    if (viewApplied.current || urlParams.get("view") !== "been") return;
    const past = seasonOptions.filter((x) => isPastSeasonLabel(x));
    if (past.length === 0) return;
    viewApplied.current = true;
    // Nobody who's been to this city yet: stay on everyone rather than show an empty list.
    const anyBeen = profiles.some(
      (p) => p.id !== currentUserId && !p.deleted_at && (!cityFilter || p.city === cityFilter) && isPastSemester(p.semester),
    );
    if (anyBeen) setSeasonFilter(past);
    // Drop ?view= so going back or refreshing doesn't bring the filter back.
    const params = new URLSearchParams(window.location.search);
    params.delete("view");
    const qs = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [urlParams, seasonOptions, setSeasonFilter, profiles, currentUserId, cityFilter]);

  // Sync season filter to URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const desired = seasonFilter.map(encodeURIComponent).join(",");
    if (seasonFilter.length > 0) {
      if (params.get("season") !== desired) {
        params.set("season", desired);
        window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
      }
    } else {
      if (params.has("season")) {
        params.delete("season");
        const query = params.toString();
        window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
      }
    }
  }, [seasonFilter]);

  // Sync overlap toggle to URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (overlapOnly) {
      if (params.get("overlap") !== "1") {
        params.set("overlap", "1");
        window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
      }
    } else {
      if (params.has("overlap")) {
        params.delete("overlap");
        const query = params.toString();
        window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
      }
    }
  }, [overlapOnly]);

  // Sync city filter to URL so user-chosen city persists across refresh
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (cityFilter && cityFilter !== "all-cities") {
      if (params.get("city") !== cityFilter) {
        params.set("city", cityFilter);
        window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
      }
    } else {
      if (params.has("city")) {
        params.delete("city");
        const query = params.toString();
        window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
      }
    }
  }, [cityFilter]);

  // Sync university filter to URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (universityFilter && universityFilter !== "all-universities") {
      if (params.get("university") !== universityFilter) {
        params.set("university", universityFilter);
        window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
      }
    } else {
      if (params.has("university")) {
        params.delete("university");
        const query = params.toString();
        window.history.replaceState(null, "", query ? `${window.location.pathname}?${query}` : window.location.pathname);
      }
    }
  }, [universityFilter]);

  const isFilterActive = Boolean(universityFilter) || Boolean(cityFilter);

  // 3-tier URL sort + shared photo-first comparator
  const sortedProfiles = useMemo(() => {
    const getTier = (p: Profile): number => {
      if (hasUrlTierSort && urlUniversity && p.university === urlUniversity) return 0;
      if (hasUrlTierSort && urlCity && p.city === urlCity) return 1;
      if (hasUrlTierSort && urlUniversity) {
        const userCountry = universityCountryMap[urlUniversity];
        if (userCountry && p.university && universityCountryMap[p.university] === userCountry) return 2;
      }
      return 3;
    };

    return [...filteredProfiles].sort((a, b) => {
      if (hasUrlTierSort) {
        const tierA = getTier(a);
        const tierB = getTier(b);
        if (tierA !== tierB) return tierA - tierB;
      }
      if (isFilterActive || hasUrlTierSort) return compareFiltered(a, b);
      return compareDefault(a, b);
    });
  }, [filteredProfiles, isFilterActive, hasUrlTierSort, urlCity, urlUniversity, universityCountryMap]);

  // eSIM tip: inside the student list after the first three people, where it is seen
  // without pushing people down.
  const esimCountry = currentProfile?.university ? universityCountryMap[currentProfile.university] : undefined;
  const esimDays = daysUntil(currentProfile?.arrival_date);
  const esimBanner = esimCountry ? (
    <ESimRecommendation
      country={esimCountry}
      city={currentProfile?.city || ""}
      placement="students_page"
      variant="compact"
      arrivalDate={currentProfile?.arrival_date}
    />
  ) : null;

  // Flatmate card: shown to anyone with a host city until a couple of months
  // after arrival. Once hidden, the eSIM tip gets its place back.
  const housingCity = currentProfile?.city?.trim() || "";
  const [flatmateCardHidden, setFlatmateCardHidden] = useState(flatmateCardDismissed);
  const showFlatmateCard =
    !!housingCity && !flatmateCardHidden && (esimDays === null || esimDays >= -60);
  // People who said they want a flatmate see it first.
  const flatmateFirst = showFlatmateCard && !!currentProfile?.looking_for?.includes("flatmate");
  const flatmateCard = showFlatmateCard ? (
    <FlatmateHousingCard city={housingCity} onDismiss={() => setFlatmateCardHidden(true)} />
  ) : null;

  // Rendering skeleton loaders during loading state
  if (loading || profilesLoading) {
    return <StudentLoadingSkeleton />;
  }

  // Quick views: everyone, people still to go, or people who've already done it (to ask for tips).
  const pastSeasons = seasonOptions.filter((x) => isPastSeasonLabel(x));
  const upcomingSeasons = seasonOptions.filter((x) => !isPastSeasonLabel(x));
  // How many people in the current city fall in each view, so a view with nobody isn't offered.
  const inCity = profiles.filter(
    (p) => p.id !== currentUserId && !p.deleted_at && (!cityFilter || p.city === cityFilter),
  );
  const beenCount = inCity.filter((p) => isPastSemester(p.semester)).length;
  const goingCount = inCity.length - beenCount;
  const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  const quickView =
    seasonFilter.length === 0
      ? "all"
      : sameSet(seasonFilter, pastSeasons)
        ? "been"
        : sameSet(seasonFilter, upcomingSeasons)
          ? "soon"
          : null;

  const myCity = currentProfile?.city || null;

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => {
        setActiveTab(value as "list" | "cities");
        // Keep the switch (and the new results) in view instead of leaving people scrolled down the old list.
        requestAnimationFrame(() => {
          const bar = document.getElementById("students-switch");
          const anchor = document.getElementById("students-switch-anchor");
          // Once the bar is stuck under the navbar, jump back to where the results start.
          if (bar && anchor && bar.getBoundingClientRect().top <= 65) anchor.scrollIntoView({ block: "start" });
        });
      }}
      className="w-full overflow-x-clip"
    >
      <SEO
        title="Find Erasmus Students by City & University | ErasMatch"
        description="Browse Erasmus students heading to your host city or university. Filter by destination, find your crew, and message before you arrive."
        path="/students"
        keywords="find erasmus students, erasmus by city, erasmus by university, erasmus profiles, erasmus flatmate search, erasmus exchange students"
      />

      {/* Blue header band */}
      <header className="relative overflow-hidden bg-[#2F5AE3] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 hidden h-72 w-72 rounded-full bg-[#F6C945] sm:block" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/4 h-64 w-64 rounded-full bg-white/10" />
        <div className="relative mx-auto max-w-7xl px-4 pb-5 pt-5 sm:px-6 sm:pb-10 sm:pt-10 lg:px-8">
          <span className="hidden items-center gap-2 rounded-full bg-[#19202C] px-3.5 py-1.5 text-sm font-bold text-white sm:inline-flex">
            <Users className="h-4 w-4 text-[#F6C945]" aria-hidden="true" /> Students
          </span>
          <h1 className="max-w-3xl font-display text-[2rem] sm:mt-3 font-extrabold leading-[1.03] tracking-[-0.035em] [text-wrap:balance] sm:text-6xl">
            {myCity ? `Find your people in ${myCity}.` : "Find your Erasmus people."}
          </h1>
          <p className="mt-3 hidden max-w-2xl text-base font-medium text-white/90 sm:block sm:text-lg">
            Filter by city, uni and dates, then say hi.
          </p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl animate-fade-in px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {showBanner && (
          <WelcomeBanner cityName={cityName} hasAvatar={hasAvatar} />
        )}

        {flatmateFirst && flatmateCard}

        {showPeopleToMeet && currentProfile && currentUserId && (
          <PeopleToMeet
            profiles={profiles}
            currentUserId={currentUserId}
            currentProfile={currentProfile}
            fullPage={showFullRecommendations}
            onShowAll={handleShowAll}
            universityCountryMap={universityCountryMap}
            onSeeEveryone={(city) => {
              setShowFullRecommendations(false);
              setActiveTab("list");
              if (city) setCityFilter(city);
              // Wait two frames for the list to render, then bring it into view under the header.
              requestAnimationFrame(() =>
                requestAnimationFrame(() =>
                  document.getElementById("student-grid")?.scrollIntoView({ behavior: "smooth", block: "start" }),
                ),
              );
            }}
          />
        )}

        {showFlatmateCard && !flatmateFirst && flatmateCard}

        {!showFullRecommendations && <div id="students-switch-anchor" className="scroll-mt-16" aria-hidden="true" />}
        {!showFullRecommendations && (
          <div
            id="students-switch"
            className="sticky top-16 z-20 -mx-4 mb-4 scroll-mt-16 bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          >
            <TabsList className="h-auto w-full rounded-full bg-secondary p-1 sm:w-auto">
              <TabsTrigger
                value="list"
                className="h-10 flex-1 rounded-full px-5 text-[15px] font-bold text-foreground/75 data-[state=active]:bg-[#19202C] data-[state=active]:text-white data-[state=active]:shadow-none dark:data-[state=active]:bg-white dark:data-[state=active]:text-[#19202C] sm:flex-none"
              >
                <Users className="mr-1.5 h-4 w-4" aria-hidden="true" />
                All students
              </TabsTrigger>
              <TabsTrigger
                value="cities"
                className="h-10 flex-1 rounded-full px-5 text-[15px] font-bold text-foreground/75 data-[state=active]:bg-[#19202C] data-[state=active]:text-white data-[state=active]:shadow-none dark:data-[state=active]:bg-white dark:data-[state=active]:text-[#19202C] sm:flex-none"
              >
                <MapPin className="mr-1.5 h-4 w-4" aria-hidden="true" />
                By city
              </TabsTrigger>
            </TabsList>
          </div>
        )}

        {!showFullRecommendations && (
          <>
            <TabsContent value="list" className="mt-0 w-full">
              <h2 className="sr-only">All students</h2>
              {pastSeasons.length > 0 && beenCount > 0 && (
                <div role="group" aria-label="Show students" className="mb-4 flex flex-wrap gap-2">
                  {[
                    { key: "all", label: "Everyone", seasons: [] as string[], count: inCity.length },
                    { key: "soon", label: "Going", seasons: upcomingSeasons, count: goingCount },
                    { key: "been", label: "Been there", seasons: pastSeasons, count: beenCount },
                  ]
                    .filter((v) => v.key === "all" || (v.seasons.length > 0 && (v.count ?? 0) > 0))
                    .map((v) => {
                      const active = quickView === v.key;
                      return (
                        <button
                          key={v.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setSeasonFilter(v.seasons);
                            window.posthog?.capture("students_quick_view", { view: v.key });
                          }}
                          className={`inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3.5 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2F5AE3] ${
                            active
                              ? "border-[#19202C] bg-[#19202C] text-white dark:border-white dark:bg-white dark:text-[#19202C]"
                              : "border-border bg-card text-foreground hover:border-foreground/40"
                          }`}
                        >
                          {v.key === "been" && <GraduationCap className="h-4 w-4" aria-hidden="true" />}
                          {v.label}
                        </button>
                      );
                    })}
                </div>
              )}
              {quickView === "been" && (
                <p className="-mt-1 mb-4 rounded-2xl bg-[#FFF4CF] px-4 py-3 text-sm font-medium text-[#19202C] dark:bg-[#F6C945]/15 dark:text-foreground">
                  These students have already done their exchange. Ask them about neighbourhoods, rent and which courses are worth it.
                </p>
              )}
              <StudentFilters
                  universityFilter={universityFilter}
                  setUniversityFilter={setUniversityFilter}
                  cityFilter={cityFilter}
                  setCityFilter={setCityFilter}
                  personalityTagsFilter={personalityTagsFilter}
                  setPersonalityTagsFilter={setPersonalityTagsFilter}
                  seasonFilter={seasonFilter}
                  setSeasonFilter={setSeasonFilter}
                  overlapOnly={overlapOnly}
                  setOverlapOnly={setOverlapOnly}
                  myWindowLabel={myWindowLabel}
                  uniqueUniversities={uniqueUniversities}
                  uniqueCities={uniqueCities}
                  seasonOptions={seasonOptions}

                  resetFilters={resetFilters}
                />

                <StudentCardGrid
                  filteredProfiles={sortedProfiles}
                  resetFilters={resetFilters}
                  featuredProfiles={featuredProfiles}
                  universityCityMap={universityCityMap}
                  hasActiveFilters={Boolean(universityFilter) || Boolean(cityFilter) || personalityTagsFilter.length > 0 || seasonFilter.length > 0 || overlapOnly}
                  hasSeasonFilter={seasonFilter.length > 0}
                  inviteRefCode={currentProfile?.ref_code ?? null}
                  inFeed={esimBanner}
                />
              </TabsContent>
              
              <TabsContent value="cities" className="mt-0 w-full">
                <CitiesView profiles={profiles} currentUserId={currentUserId} />
              </TabsContent>
          </>
        )}
      </div>
    </Tabs>
  );
};

export default Students;
