import React, { useState, useEffect, useMemo } from "react";
import { Profile } from "@/types";
import { useStudentsData } from "@/hooks/useStudentsData";
import { useProfiles } from "@/hooks/useProfiles";
import StudentLoadingSkeleton from "@/components/student/StudentLoadingSkeleton";
import StudentFilters from "@/components/student/StudentFilters";
import StudentCardGrid from "@/components/student/StudentCardGrid";
import CitiesView from "@/components/student/CitiesView";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Users, MapPin } from "lucide-react";
import { useLocation, Link } from "react-router-dom";
import { WelcomeBanner } from "@/components/WelcomeBanner";
import { ESimRecommendation } from "@/components/esim/ESimRecommendation";
import { FlatmateHousingCard, flatmateCardDismissed } from "@/components/flatmates/FlatmateHousingCard";
import { daysUntil, ESIM_SOON_DAYS } from "@/lib/airalo";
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
    
    // Scroll to top when the page loads
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }, [location, profiles, currentUserId]);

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

  // eSIM tip: at the top when the trip is close (that's when people buy one),
  // otherwise below the people to meet so it doesn't push them down.
  const esimCountry = currentProfile?.university ? universityCountryMap[currentProfile.university] : undefined;
  const esimDays = daysUntil(currentProfile?.arrival_date);
  const esimSoon = esimDays !== null && esimDays >= 0 && esimDays <= ESIM_SOON_DAYS;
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

  return (
    <div className="max-w-7xl mx-auto py-4 sm:py-6 md:py-8 px-4 sm:px-6 lg:px-8 animate-fade-in overflow-x-hidden w-full">
      <SEO
        title="Find Erasmus Students by City & University | ErasMatch"
        description="Browse Erasmus students heading to your host city or university. Filter by destination, find your crew, and message before you arrive."
        path="/students"
        keywords="find erasmus students, erasmus by city, erasmus by university, erasmus profiles, erasmus flatmate search, erasmus exchange students"
      />
      {showBanner && (
        <WelcomeBanner cityName={cityName} hasAvatar={hasAvatar} />
      )}

      {esimBanner && esimSoon && esimBanner}

      {flatmateFirst && flatmateCard}

      {showPeopleToMeet && currentProfile && currentUserId && (
        <PeopleToMeet
          profiles={profiles}
          currentUserId={currentUserId}
          currentProfile={currentProfile}
          fullPage={showFullRecommendations}
          onShowAll={handleShowAll}
          universityCountryMap={universityCountryMap}
        />
      )}

      {showFlatmateCard ? (!flatmateFirst && flatmateCard) : esimBanner && !esimSoon && esimBanner}
      
      {!showFullRecommendations && (
        <>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-foreground mb-4">Find Erasmus Students</h1>

          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "list" | "cities")} className="mb-4 w-full overflow-hidden">
            <TabsList className="w-full md:w-auto bg-muted/50 mb-4">
              <TabsTrigger value="list" className="flex items-center space-x-1.5 px-3 sm:px-4 py-2 text-sm sm:text-base flex-1 md:flex-none">
                <Users className="h-4 w-4 mr-1 sm:mr-1.5" />
                <span>All Students</span>
              </TabsTrigger>
              <TabsTrigger value="cities" className="flex items-center space-x-1.5 px-3 sm:px-4 py-2 text-sm sm:text-base flex-1 md:flex-none">
                <MapPin className="h-4 w-4 mr-1 sm:mr-1.5" />
                <span>By City</span>
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="list" className="mt-0 w-full">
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
              />
            </TabsContent>
            
            <TabsContent value="cities" className="mt-0 w-full">
              <CitiesView profiles={profiles} currentUserId={currentUserId} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
};

export default Students;
