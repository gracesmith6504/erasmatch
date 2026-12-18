import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { School, MapPin, X, User, ChevronDown, ChevronUp, Search, SlidersHorizontal, CalendarRange, GraduationCap, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PERSONALITY_TAGS } from "@/components/profile/constants";
import { isPastSeasonLabel } from "@/lib/semesterParsing";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";


interface StudentFiltersProps {
  universityFilter: string;
  setUniversityFilter: (value: string) => void;
  cityFilter: string;
  setCityFilter: (value: string) => void;
  personalityTagsFilter: string[];
  setPersonalityTagsFilter: (tags: string[]) => void;
  seasonFilter: string[];
  setSeasonFilter: (tags: string[]) => void;
  overlapOnly: boolean;
  setOverlapOnly: (v: boolean) => void;
  myWindowLabel: string | null;
  uniqueUniversities: string[];
  uniqueCities: string[];
  seasonOptions: string[];
  resetFilters: () => void;
}

const StudentFilters = ({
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
  resetFilters,
}: StudentFiltersProps) => {

  const isMobile = useIsMobile();
  const [showAllTags, setShowAllTags] = useState(false);
  const [uniSearch, setUniSearch] = useState("");
  const [uniDropdownOpen, setUniDropdownOpen] = useState(false);
  const uniRef = useRef<HTMLDivElement>(null);
  const [citySearch, setCitySearch] = useState("");
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const cityRef = useRef<HTMLDivElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (uniRef.current && !uniRef.current.contains(e.target as Node)) {
        setUniDropdownOpen(false);
      }
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) {
        setCityDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Server-side alias-aware search, intersected with universities that have students
  const [rpcMatches, setRpcMatches] = useState<string[] | null>(null);
  const reqIdRef = useRef(0);
  useEffect(() => {
    const q = uniSearch.trim();
    if (!q) {
      setRpcMatches(null);
      return;
    }
    const myReq = ++reqIdRef.current;
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("search_universities", {
        _q: q,
        _limit: 100,
        _city: null,
      });
      if (myReq !== reqIdRef.current) return;
      if (error || !data) {
        setRpcMatches([]);
        return;
      }
      setRpcMatches((data as Array<{ name: string }>).map((r) => r.name));
    }, 250);
    return () => clearTimeout(t);
  }, [uniSearch]);

  const filteredUniversities = (() => {
    const q = uniSearch.trim().toLowerCase();
    if (!q) return uniqueUniversities;
    const localHits = uniqueUniversities.filter((u) => u.toLowerCase().includes(q));
    // Merge RPC results (full DB, alias-aware) with local hits — do NOT intersect.
    // Selecting a university with zero students is fine; the grid will show its empty state.
    const seen = new Set<string>();
    const merged: string[] = [];
    const source = [...(rpcMatches ?? []), ...localHits];
    for (const n of source) {
      const key = n.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        const canonical = uniqueUniversities.find((u) => u.toLowerCase() === key) || n;
        merged.push(canonical);
      }
    }
    return merged;
  })();

  const handleSeasonToggle = (season: string) => {
    if (seasonFilter.includes(season)) {
      setSeasonFilter(seasonFilter.filter(s => s !== season));
    } else {
      setSeasonFilter([...seasonFilter, season]);
    }
  };

  const activeFilterCount =
    (universityFilter ? 1 : 0) +
    (cityFilter ? 1 : 0) +
    (personalityTagsFilter.length > 0 ? 1 : 0) +
    (seasonFilter.length > 0 ? 1 : 0) +
    (overlapOnly ? 1 : 0);


  const isAnyFilterActive = activeFilterCount > 0;

  const handleTagToggle = (tagValue: string) => {
    if (personalityTagsFilter.includes(tagValue)) {
      setPersonalityTagsFilter(personalityTagsFilter.filter(tag => tag !== tagValue));
    } else {
      setPersonalityTagsFilter([...personalityTagsFilter, tagValue]);
    }
  };


  // Personality tags rendered as a single group inside the Advanced Filters dropdown.

  const filterContent = (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Searchable University Filter */}
        <div ref={uniRef} className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              autoFocus={false}
              className="h-12 pl-9 pr-9 border-border focus:border-[#2F5AE3]"
              placeholder="Search university..."
              value={universityFilter && !uniDropdownOpen ? universityFilter : uniSearch}
              onChange={(e) => {
                setUniSearch(e.target.value);
                setUniDropdownOpen(true);
                if (!e.target.value) setUniversityFilter("");
              }}
              onFocus={() => {
                setUniDropdownOpen(true);
                if (universityFilter) setUniSearch(universityFilter);
              }}
            />
            {universityFilter && (
              <button
                type="button"
                aria-label="Clear university"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setUniversityFilter("");
                  setUniSearch("");
                }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {uniDropdownOpen && (
            <div className="absolute z-50 mt-1 w-full bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
              <div
                className="px-4 py-2 text-sm cursor-pointer hover:bg-accent transition-colors text-muted-foreground"
                onClick={() => {
                  setUniversityFilter("");
                  setUniSearch("");
                  setUniDropdownOpen(false);
                }}
              >
                All Universities
              </div>
              {filteredUniversities.map((uni) => (
                <div
                  key={uni}
                  className="px-4 py-2 text-sm cursor-pointer hover:bg-accent transition-colors text-foreground"
                  onClick={() => {
                    setUniversityFilter(uni);
                    setUniSearch("");
                    setUniDropdownOpen(false);
                    if (isMobile) setSheetOpen(false);
                  }}
                >
                  {uni}
                </div>
              ))}
              {filteredUniversities.length === 0 && (
                <div className="px-4 py-2 text-sm text-muted-foreground">No results</div>
              )}
            </div>
          )}
        </div>

        {/* Searchable City Filter */}
        <div ref={cityRef} className="relative">
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              autoFocus={false}
              className="h-12 pl-9 pr-9 border-border focus:border-[#2F5AE3]"
              placeholder="Search city..."
              value={cityFilter && !cityDropdownOpen ? cityFilter : citySearch}
              onChange={(e) => {
                setCitySearch(e.target.value);
                setCityDropdownOpen(true);
                if (!e.target.value) setCityFilter("");
              }}
              onFocus={() => {
                setCityDropdownOpen(true);
                if (cityFilter) setCitySearch(cityFilter);
              }}
            />
            {cityFilter && (
              <button
                type="button"
                aria-label="Clear city"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setCityFilter("");
                  setCitySearch("");
                }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {cityDropdownOpen && (
            <div className="absolute z-50 mt-1 w-full bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
              <div
                className="px-4 py-2 text-sm cursor-pointer hover:bg-accent transition-colors text-muted-foreground"
                onClick={() => {
                  setCityFilter("");
                  setCitySearch("");
                  setCityDropdownOpen(false);
                }}
              >
                All Cities
              </div>
              {uniqueCities
                .filter((city) => city.toLowerCase().includes(citySearch.toLowerCase()))
                .map((city) => (
                  <div
                    key={city}
                    className="px-4 py-2 text-sm cursor-pointer hover:bg-accent transition-colors text-foreground"
                    onClick={() => {
                      setCityFilter(city);
                      setCitySearch("");
                      setCityDropdownOpen(false);
                      if (isMobile) setSheetOpen(false);
                    }}
                  >
                    {city}
                  </div>
                ))}
              {uniqueCities.filter((city) => city.toLowerCase().includes(citySearch.toLowerCase())).length === 0 && (
                <div className="px-4 py-2 text-sm text-muted-foreground">No results</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Advanced filters (collapsible) */}
      <div className="mt-5 border-t border-border/60 pt-4">
        <button
          type="button"
          onClick={() => setAdvancedOpen((v) => !v)}
          className="w-full flex items-center justify-between text-sm font-medium text-foreground hover:text-foreground/80 transition-colors"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            Advanced filters
            {(personalityTagsFilter.length > 0 || seasonFilter.length > 0 || overlapOnly) && (
              <span className="inline-flex items-center justify-center rounded-full bg-[#2F5AE3] px-2 py-0.5 text-[11px] font-bold text-white">
                {personalityTagsFilter.length + seasonFilter.length + (overlapOnly ? 1 : 0)} selected
              </span>
            )}
          </span>
          {advancedOpen ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        <div
          className={`grid transition-all duration-300 ease-out ${
            advancedOpen ? "grid-rows-[1fr] opacity-100 mt-4" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden space-y-5">
            {/* Overlap with my stay */}
            {myWindowLabel && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/30 px-4 py-3">
                <div className="flex items-start gap-2 min-w-0">
                  <CalendarRange className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground">Overlapping with my stay</div>
                    <div className="text-xs text-muted-foreground truncate">Your dates: {myWindowLabel}</div>
                  </div>
                </div>
                <Switch checked={overlapOnly} onCheckedChange={setOverlapOnly} aria-label="Only show people whose dates overlap with mine" />
              </div>
            )}

            {/* Semester filter */}
            {seasonOptions.length > 0 && (() => {
              const upcoming = seasonOptions.filter((s) => !isPastSeasonLabel(s));
              const past = seasonOptions.filter((s) => isPastSeasonLabel(s));
              const renderChip = (season: string, variant: "upcoming" | "alumni") => {
                const isSelected = seasonFilter.includes(season);
                const selectedClass =
                  variant === "alumni"
                    ? "border-[#19202C] bg-[#F6C945] font-semibold text-[#19202C]"
                    : "border-[#2F5AE3] bg-[#2F5AE3] font-semibold text-white";
                return (
                  <button
                    type="button"
                    key={season}
                    aria-pressed={isSelected}
                    className={`inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isSelected ? selectedClass : "border-border bg-card text-foreground/80 hover:border-foreground/40 hover:text-foreground"}`}
                    onClick={() => handleSeasonToggle(season)}
                  >
                    {variant === "alumni" && <GraduationCap className="mr-1 h-3.5 w-3.5" aria-hidden="true" />}
                    {season}
                    {isSelected && <X className="ml-1 h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                );
              };
              return (
                <div className="space-y-4">
                  {upcoming.length > 0 && (
                    <div>
                      <div className="flex items-center text-sm font-medium mb-2 text-foreground">
                        <Users className="mr-2 h-4 w-4 text-[#2F5AE3]" aria-hidden="true" />
                        <span>Going soon</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {upcoming.map((s) => renderChip(s, "upcoming"))}
                      </div>
                    </div>
                  )}
                  {past.length > 0 && (
                    <div>
                      <div className="flex items-center text-sm font-medium mb-1 text-foreground">
                        <GraduationCap className="mr-2 h-4 w-4 text-amber-500" />
                        <span>Already been</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {past.map((s) => renderChip(s, "alumni"))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Personality Tags */}
            <div className="flex items-center text-sm font-medium mb-3 text-foreground">
              <User className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Interests</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {PERSONALITY_TAGS.map((tag) => {
                const isSelected = personalityTagsFilter.includes(tag.value);
                return (
                  <button
                    type="button"
                    key={tag.value}
                    aria-pressed={isSelected}
                    className={`inline-flex min-h-[36px] items-center rounded-full border px-3.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected ? "border-[#2F5AE3] bg-[#2F5AE3] font-semibold text-white" : "border-border bg-card text-foreground/80 hover:border-foreground/40 hover:text-foreground"
                    }`}
                    onClick={() => handleTagToggle(tag.value)}
                  >
                    <span aria-hidden="true">{tag.icon}</span>&nbsp;{tag.label}
                    {isSelected && <X className="ml-1 h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {isAnyFilterActive && (
        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-border">
          <div className="text-sm text-muted-foreground mr-1">Active filters:</div>
          {universityFilter && universityFilter !== "all-universities" && (
            <div className="inline-flex items-center rounded-full bg-[#E8EEFD] py-1 pl-3 pr-1 text-sm font-semibold text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]">
              University: {universityFilter}
              <button type="button" aria-label="Remove university filter" className="ml-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#2F5AE3]/15" onClick={() => setUniversityFilter("")}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {cityFilter && cityFilter !== "all-cities" && (
            <div className="inline-flex items-center rounded-full bg-[#E8EEFD] py-1 pl-3 pr-1 text-sm font-semibold text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]">
              City: {cityFilter}
              <button type="button" aria-label="Remove city filter" className="ml-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#2F5AE3]/15" onClick={() => setCityFilter("")}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {overlapOnly && (
            <div className="inline-flex items-center rounded-full bg-[#E8EEFD] py-1 pl-3 pr-1 text-sm font-semibold text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]">
              Overlapping my stay
              <button type="button" aria-label="Remove dates filter" className="ml-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#2F5AE3]/15" onClick={() => setOverlapOnly(false)}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
          {seasonFilter.length > 0 && (
            <div className="inline-flex items-center rounded-full bg-[#E8EEFD] py-1 pl-3 pr-1 text-sm font-semibold text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]">
              {seasonFilter.length} season{seasonFilter.length > 1 ? 's' : ''}
              <button type="button" aria-label="Remove semester filter" className="ml-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#2F5AE3]/15" onClick={() => setSeasonFilter([])}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {personalityTagsFilter.length > 0 && (
            <div className="inline-flex items-center rounded-full bg-[#E8EEFD] py-1 pl-3 pr-1 text-sm font-semibold text-[#1E3FB0] dark:bg-[#2F5AE3]/20 dark:text-[#B7C8FF]">
              {personalityTagsFilter.length} interest{personalityTagsFilter.length > 1 ? 's' : ''}
              <button type="button" aria-label="Remove interests filter" className="ml-1 flex h-7 w-7 items-center justify-center rounded-full hover:bg-[#2F5AE3]/15" onClick={() => setPersonalityTagsFilter([])}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            resetFilters();
            if (isMobile) setSheetOpen(false);
          }}
          className="rounded-full text-muted-foreground hover:text-foreground hover:bg-secondary"
          disabled={!isAnyFilterActive}
        >
          Reset all
        </Button>
      </div>
    </>
  );

  // Mobile: show a button that opens a bottom sheet
  if (isMobile) {
    const handleSheetChange = (open: boolean) => {
      setSheetOpen(open);
      // When sheet closes (e.g. after applying a filter), scroll grid into view
      if (!open) {
        requestAnimationFrame(() => {
          const grid = document.getElementById("student-grid");
          if (grid) {
            const y = grid.getBoundingClientRect().top + window.pageYOffset - 80;
            window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
          }
        });
      }
    };
    return (
      <div className="mb-4">
        <Sheet open={sheetOpen} onOpenChange={handleSheetChange}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              className="h-12 w-full justify-between rounded-full border-2 border-border bg-card px-5 text-[15px] font-bold"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4" />
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="bottom"
            className="max-h-[85vh] overflow-y-auto rounded-t-2xl"
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <SheetHeader>
              <SheetTitle className="text-left">Filters</SheetTitle>
            </SheetHeader>
            <div className="pt-4">
              {filterContent}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    );
  }

  // Desktop: show filters inline as before
  return (
    <div className="mb-8 rounded-[24px] bg-card p-4 shadow-[0_18px_40px_-30px_rgba(25,32,44,0.45)] ring-1 ring-border/70 sm:p-5">
      {filterContent}
    </div>
  );
};

export default StudentFilters;
