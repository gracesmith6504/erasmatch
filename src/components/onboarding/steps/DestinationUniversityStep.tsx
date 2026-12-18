import { canonicalCity } from "@/lib/cityName";
import { useState, useEffect, useRef } from "react";
import { OnboardingLayout } from "../OnboardingLayout";
import { Button } from "@/components/ui/button";
import { ArrowRight, MapPin, School, Check, ChevronsUpDown, Plus, Briefcase, Loader2 } from "lucide-react";
import { CityAutocomplete } from "@/components/CityAutocomplete";
import { supabase } from "@/integrations/supabase/client";
import { autoAddUniversity } from "@/components/university/useAutoAddUniversity";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { ProfileUpdate } from "../types";

type UniRow = { id: number; name: string; city: string | null; country: string | null; score?: number };

const CONFIDENT_MATCH_SCORE = 600;

const INTERNSHIP_SENTINEL = "Internship/Work";

const normalizeString = (str: string) =>
  str.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

type DestinationUniversityStepProps = {
  initialValue: string;
  initialCity?: string;
  onNext: () => void;
  onBack: () => void;
  onUpdateProfile: (data: ProfileUpdate) => Promise<boolean>;
};

export const DestinationUniversityStep = ({
  initialValue,
  initialCity = "",
  onNext,
  onBack,
  onUpdateProfile,
}: DestinationUniversityStepProps) => {
  const [isInternship, setIsInternship] = useState(initialValue === INTERNSHIP_SENTINEL);
  const [city, setCity] = useState<string>(initialCity);
  const [university, setUniversity] = useState(
    initialValue && initialValue !== INTERNSHIP_SENTINEL ? initialValue : ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uniOpen, setUniOpen] = useState(false);
  const [uniSearch, setUniSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchedUniversities, setSearchedUniversities] = useState<UniRow[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqIdRef = useRef(0);

  const trimmedCity = city.trim();

  useEffect(() => {
    if (isInternship) {
      setSearchedUniversities([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const myReq = ++reqIdRef.current;
    if (uniSearch.trim()) setIsSearching(true);
    debounceRef.current = setTimeout(async () => {
      const { data, error } = await (supabase as any).rpc("search_universities", {
        _q: uniSearch.trim(),
        _limit: uniSearch.trim() ? 100 : 50,
        _city: trimmedCity || null,
      });
      if (myReq !== reqIdRef.current) return;
      if (error) {
        console.error("search_universities error", error);
        setSearchedUniversities([]);
      } else {
        setSearchedUniversities((data ?? []) as UniRow[]);
      }
      setIsSearching(false);
    }, uniSearch.trim() ? 250 : 0);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [uniSearch, trimmedCity, isInternship]);

  // When the city changes, clear the selected university — it may not be
  // in the new city. Keep it only if the user hasn't touched the city yet.
  const prevCityRef = useRef(trimmedCity);
  useEffect(() => {
    if (prevCityRef.current && trimmedCity !== prevCityRef.current) {
      setUniversity("");
    }
    prevCityRef.current = trimmedCity;
  }, [trimmedCity]);

  const hasExactMatch = (() => {
    if (!uniSearch.trim()) return true;
    const q = normalizeString(uniSearch);
    if (searchedUniversities.some((u) => normalizeString(u.name) === q)) return true;
    const top = searchedUniversities[0];
    return !!top && (top.score ?? 0) >= CONFIDENT_MATCH_SCORE;
  })();

  const showAddOption = uniSearch.trim().length > 1 && !hasExactMatch && !isAdding;

  const handleSelectUniversity = (uni: UniRow) => {
    setUniversity(uni.name);
    if (uni.city && !trimmedCity) setCity(canonicalCity(uni.city));
    setUniOpen(false);
    setUniSearch("");
  };

  const handleAddCustomUniversity = async () => {
    const trimmed = uniSearch.trim();
    if (!trimmed || isAdding) return;
    setIsAdding(true);
    try {
      await autoAddUniversity(trimmed, city || "");
      setUniversity(trimmed);
      setUniOpen(false);
      setUniSearch("");
    } finally {
      setIsAdding(false);
    }
  };

  const switchToInternship = () => {
    setIsInternship(true);
    setUniversity("");
  };

  const switchToStudy = () => {
    setIsInternship(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedCity) return;

    setIsSubmitting(true);
    try {
      const success = await onUpdateProfile({
        university: isInternship ? INTERNSHIP_SENTINEL : (university.trim() || null),
        city: trimmedCity,
      });
      if (success) onNext();
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = isInternship
    ? trimmedCity.length > 0
    : university.trim().length > 0 && trimmedCity.length > 0;

  return (
    <OnboardingLayout currentStep={2} totalSteps={6} onBack={onBack}>
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="rounded-full w-16 h-16 flex items-center justify-center bg-[#F6C945]">
              {isInternship ? (
                <Briefcase className="h-8 w-8 text-[#19202C]" aria-hidden="true" />
              ) : (
                <MapPin className="h-8 w-8 text-[#19202C]" aria-hidden="true" />
              )}
            </div>
          </div>
          <h1 className="font-display text-[1.85rem] font-extrabold leading-[1.1] tracking-[-0.03em] mb-2 text-foreground [text-wrap:balance] sm:text-[2.1rem]">
            {isInternship ? "Where are you based?" : "Where are you headed?"}
          </h1>
          <p className="text-base text-muted-foreground">
            {isInternship
              ? "Tell us the city for your internship or placement."
              : "Pick your destination city and we'll show universities there."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-[24px] bg-card p-5 ring-1 ring-border/60 shadow-[0_20px_50px_-30px_rgba(25,32,44,0.35)] space-y-4">
            {/* City — always first */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1.5 ml-0.5 flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {isInternship ? "City" : "Destination city"}
              </p>
              <CityAutocomplete
                value={city}
                onChange={setCity}
                placeholder={isInternship ? "Where are you based? (e.g. Lisbon)" : "Where are you going? (e.g. Budapest)"}
              />
            </div>

            {/* University — shown after city is selected (study mode only) */}
            {!isInternship && trimmedCity && (
              <div className="animate-fade-in">
                <p className="text-xs font-medium text-muted-foreground mb-1.5 ml-0.5 flex items-center gap-1">
                  <School className="h-3 w-3" />
                  Host university
                </p>
                <Popover open={uniOpen} onOpenChange={setUniOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      role="combobox"
                      aria-expanded={uniOpen}
                      aria-label={university ? `Host university: ${university}` : "Choose your host university"}
                      className={cn(
                        "w-full justify-between",
                        !university && "text-muted-foreground"
                      )}
                    >
                      <span className="truncate">
                        {university || "Search your university..."}
                      </span>
                      <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Search universities..."
                        value={uniSearch}
                        onValueChange={setUniSearch}
                        className="bg-background"
                      />
                      <CommandList className="max-h-[320px]">
                        {isSearching && (
                          <div className="flex items-center justify-center gap-2 py-3 text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-xs">Searching...</span>
                          </div>
                        )}
                        <CommandGroup>
                          {searchedUniversities.map((uni) => (
                            <CommandItem
                              key={uni.id}
                              value={uni.name}
                              onSelect={() => handleSelectUniversity(uni)}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4 shrink-0",
                                  university === uni.name ? "opacity-100" : "opacity-0"
                                )}
                              />
                              <div className="flex flex-col">
                                <span>{uni.name}</span>
                                {uni.city && (
                                  <span className="text-xs text-muted-foreground">
                                    {uni.city}
                                    {uni.country ? `, ${uni.country}` : ""}
                                  </span>
                                )}
                              </div>
                            </CommandItem>
                          ))}
                          {showAddOption && (
                            <CommandItem
                              value={`custom-add-${uniSearch}`}
                              onSelect={handleAddCustomUniversity}
                              className="text-primary"
                            >
                              <Plus className="mr-2 h-4 w-4" />
                              Add "{uniSearch.trim()}"
                            </CommandItem>
                          )}
                          {isAdding && (
                            <CommandItem value="adding-indicator" disabled className="text-muted-foreground">
                              <Plus className="mr-2 h-4 w-4 animate-spin" />
                              Adding...
                            </CommandItem>
                          )}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            )}
          </div>

          <div className="text-center">
            {!isInternship ? (
              <button
                type="button"
                onClick={switchToInternship}
                className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
              >
                Moving for an internship or work instead?
              </button>
            ) : (
              <button
                type="button"
                onClick={switchToStudy}
                className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
              >
                ← Back to study abroad
              </button>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || !canSubmit}
            className="w-full h-14 rounded-full bg-[#19202C] text-base font-bold text-white hover:bg-[#19202C]/90 dark:bg-[#F6C945] dark:text-[#19202C] dark:hover:bg-[#F6C945]/90"
          >
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>

          <button
            type="button"
            onClick={async () => {
              const success = await onUpdateProfile({ university: null, city: null });
              if (success) onNext();
            }}
            className="mx-auto mt-1 block min-h-[40px] px-3 text-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            I don't know yet
          </button>
        </form>
      </div>
    </OnboardingLayout>
  );
};
