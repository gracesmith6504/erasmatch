
import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Users, UserPlus, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Profile } from "@/types";
import StudentCard from "./StudentCard";
import {
  Pagination,
  PaginationContent,
  PaginationItem
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLocation } from "react-router-dom";
import InviteFriendModal from "@/components/share/InviteFriendModal";
import { useFlatmateFlags } from "@/hooks/useFlatmates";

interface StudentCardGridProps {
  filteredProfiles: Profile[];
  resetFilters: () => void;
  featuredProfiles?: Profile[];
  universityCityMap?: Record<string, string>;
  hasActiveFilters?: boolean;
  hasSeasonFilter?: boolean;
  inviteRefCode?: string | null;
}

const ITEMS_PER_PAGE = 20; // Reduced from 40 to 20 for better performance
const PAGINATION_STATE_KEY = "studentGridPaginationState";

const StudentCardGrid = ({ filteredProfiles, resetFilters, featuredProfiles = [], universityCityMap = {}, hasActiveFilters = false, hasSeasonFilter = false, inviteRefCode = null }: StudentCardGridProps) => {
  const location = useLocation();
  const [currentPage, setCurrentPage] = useState(1);
  const [inviteOpen, setInviteOpen] = useState(false);
  const isMobile = useIsMobile();

  // Process profiles to remove featured profiles from the main list to avoid duplication
  const processedProfiles = useMemo(() => {
    if (featuredProfiles.length === 0) return filteredProfiles;
    
    // Create a Set of featured profile IDs for efficient lookup
    const featuredIds = new Set(featuredProfiles.map(fp => fp.id));
    
    // Filter out featured profiles from the main list to prevent duplication
    return filteredProfiles.filter(p => !featuredIds.has(p.id));
  }, [filteredProfiles, featuredProfiles]);

  // Calculate total pages based on the processed profiles (excluding featured ones)
  const totalPages = Math.ceil(processedProfiles.length / ITEMS_PER_PAGE);

  // Store current page in session storage when it changes
  useEffect(() => {
    sessionStorage.setItem(PAGINATION_STATE_KEY, currentPage.toString());
  }, [currentPage]);

  // Restore pagination state from session storage on component mount
  useEffect(() => {
    const savedPage = sessionStorage.getItem(PAGINATION_STATE_KEY);
    if (savedPage) {
      const parsedPage = parseInt(savedPage, 10);
      // Ensure the page is valid for current data
      if (parsedPage > 0 && parsedPage <= Math.ceil(processedProfiles.length / ITEMS_PER_PAGE)) {
        setCurrentPage(parsedPage);
      }
    }
  }, [processedProfiles.length]);

  // Reset to page 1 only when filters change (profile length changes)
  useEffect(() => {
    // Only reset to page 1 when filters change, not when returning from a profile
    const comingFromProfile = location.state?.fromProfile;
    if (!comingFromProfile) {
      setCurrentPage(1);
    }
  }, [filteredProfiles.length, location.state]);

  const currentProfiles = useMemo(() => {
    // For page 1, include featured profiles at the top
    if (currentPage === 1 && featuredProfiles.length > 0) {
      // Only use featured profiles that are also in the filtered list
      const featuredInFilter = featuredProfiles.filter(fp =>
        filteredProfiles.some(p => p.id === fp.id)
      );
      
      // Calculate how many regular profiles to show on page 1 after featured profiles
      const remainingSlots = ITEMS_PER_PAGE - featuredInFilter.length;
      const page1RegularProfiles = processedProfiles.slice(0, remainingSlots);
      
      // Combine featured profiles with regular ones for page 1
      return [...featuredInFilter, ...page1RegularProfiles];
    }
    
    // For pages beyond the first, calculate the correct slice of regular profiles
    const start = (currentPage - 1) * ITEMS_PER_PAGE - (currentPage > 1 ? featuredProfiles.length : 0);
    const adjustedStart = Math.max(0, start); // Ensure we don't go below 0
    
    return processedProfiles.slice(adjustedStart, adjustedStart + ITEMS_PER_PAGE);
  }, [currentPage, processedProfiles, featuredProfiles, filteredProfiles]);

  // Which people on this page have a flatmate search the viewer can see.
  const { data: flatmateFlags } = useFlatmateFlags(currentProfiles.map((p) => p.id));

  const scrollToGrid = () => {
    const grid = document.getElementById("student-grid");
    if (grid) {
      const yOffset = isMobile ? -80 : -120;
      const y = grid.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      setCurrentPage(prev => prev - 1);
      setTimeout(scrollToGrid, 0);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      setCurrentPage(prev => prev + 1);
      setTimeout(scrollToGrid, 0);
    }
  };

  // Calculate the total number of profiles (including featured ones)
  const totalProfileCount = filteredProfiles.length;
  // Calculate the displayed count, factoring in featured profiles on page 1
  const displayedCount = Math.min(currentProfiles.length, ITEMS_PER_PAGE);

  return (
    <div id="student-grid">
      <div className="mb-4 md:mb-6 text-sm text-gray-600">
        Showing <span className="font-medium text-gray-900">{displayedCount}</span> of <span className="font-medium text-gray-900">{totalProfileCount}</span> students
      </div>

      {filteredProfiles.length === 0 ? (
        <div className="text-center py-12 md:py-16 bg-card rounded-2xl shadow-soft border border-border/60">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary text-foreground mb-4">
            {hasActiveFilters ? <Users className="h-8 w-8" /> : <UserPlus className="h-8 w-8" />}
          </div>
          <h2 className="text-xl font-display font-semibold text-foreground mb-2">
            {hasSeasonFilter
              ? "No students match your selected semesters yet"
              : hasActiveFilters
                ? "No students match your current filters"
                : "No students here yet"}
          </h2>
          <p className="text-muted-foreground mb-6 px-4 max-w-md mx-auto text-sm sm:text-base">
            {hasSeasonFilter
              ? "Try removing an Upcoming Squad or Ask an Alumnus filter, or invite a friend to fill the gap."
              : hasActiveFilters
                ? "Try clearing a filter or two, or invite a friend who fits the bill."
                : "Be the first to invite your crew and start the conversation."}
          </p>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center items-stretch sm:items-center px-4">
            {hasActiveFilters && (
              <Button variant="outline" onClick={resetFilters} className="gap-1.5">
                <RotateCcw className="h-4 w-4" />
                Reset filters
              </Button>
            )}
            {inviteRefCode && (
              <Button onClick={() => setInviteOpen(true)} className="gap-1.5">
                <UserPlus className="h-4 w-4" />
                Invite a friend
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            {currentProfiles.map((profile, i) => (
              <StudentCard
                key={profile.id}
                profile={profile}
                isFeatured={currentPage === 1 && featuredProfiles.some(fp => fp.id === profile.id)}
                universityCity={profile.university ? universityCityMap[profile.university] || null : null}
                priority={i < 3}
                flatmateSearch={flatmateFlags?.has(profile.id) ?? false}
              />
            ))}
          </div>

          <Pagination className="mb-8">
            <PaginationContent>
              <PaginationItem>
                <Button 
                  variant="outline"
                  size="sm"
                  className={cn("gap-1", currentPage === 1 ? "opacity-50 cursor-not-allowed" : "")}
                  onClick={handlePrevious}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </Button>
              </PaginationItem>
              <PaginationItem>
                <span className="px-4 py-2 text-sm text-gray-700">
                  Page {currentPage} of {totalPages}
                </span>
              </PaginationItem>
              <PaginationItem>
                <Button 
                  variant="outline"
                  size="sm"
                  className={cn("gap-1", currentPage === totalPages ? "opacity-50 cursor-not-allowed" : "")}
                  onClick={handleNext}
                  disabled={currentPage === totalPages}
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </>
      )}

      {inviteRefCode && (
        <InviteFriendModal
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          refCode={inviteRefCode}
        />
      )}
    </div>
  );
};

export default StudentCardGrid;
