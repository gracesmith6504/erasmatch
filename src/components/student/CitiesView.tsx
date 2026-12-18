
import React, { useState, useMemo } from "react";
import { Profile } from "@/types";
import CityCard from "./CityCard";
import CityProfileList from "./CityProfileList";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { compareFiltered } from "@/lib/studentOrdering";

interface CitiesViewProps {
  profiles: Profile[];
  currentUserId: string | null;
}

const CitiesView = ({ profiles, currentUserId }: CitiesViewProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState<string | null>(null);

  // Filter out current user and deleted users from profiles
  const filteredProfiles = useMemo(() => {
    return profiles.filter(profile => 
      profile.id !== currentUserId && !profile.deleted_at
    );
  }, [profiles, currentUserId]);
  
  // Get unique cities and count students in each
  const cityData = useMemo(() => {
    const cities = new Map<string, number>();
    
    filteredProfiles.forEach(profile => {
      if (profile.city) {
        const count = cities.get(profile.city) || 0;
        cities.set(profile.city, count + 1);
      }
    });
    
    return Array.from(cities.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count); // Sort by count descending
  }, [filteredProfiles]);
  
  // Filter cities based on search
  const filteredCities = useMemo(() => {
    if (!searchTerm) return cityData;
    
    const term = searchTerm.toLowerCase();
    return cityData.filter(item => 
      item.city.toLowerCase().includes(term)
    );
  }, [cityData, searchTerm]);
  
  // Get profiles for selected city using shared photo-first comparator
  const cityProfiles = useMemo(() => {
    if (!selectedCity) return [];
    const inCity = filteredProfiles.filter(profile => profile.city === selectedCity);
    return [...inCity].sort(compareFiltered);
  }, [filteredProfiles, selectedCity]);

  return (
    <div className="animate-fade-in">
      
      {!selectedCity && (
        <>
          <div className="relative mb-6">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-muted-foreground">
              <Search className="h-5 w-5" aria-hidden="true" />
            </div>
            <Input
              placeholder="Search cities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-12 rounded-full border-2 border-border bg-card pl-10 text-base focus:border-[#2F5AE3]"
            />
          </div>
          
          <div className="mb-4 text-sm text-muted-foreground">
            Showing <span className="font-bold text-foreground">{filteredCities.length}</span> {filteredCities.length === 1 ? "city" : "cities"} with students
          </div>
          
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCities.map(({ city, count }) => (
              <CityCard
                key={city}
                city={city}
                studentCount={count}
                isSelected={city === selectedCity}
                onClick={() => setSelectedCity(city)}
              />
            ))}
            
            {filteredCities.length === 0 && (
              <div className="col-span-full rounded-[24px] bg-[#E8EEFD] py-10 text-center dark:bg-[#2F5AE3]/15">
                <h2 className="mb-2 font-display text-xl font-extrabold text-foreground">No cities found</h2>
                <p className="text-foreground/75">Try adjusting your search term</p>
              </div>
            )}
          </div>
        </>
      )}
      
      {selectedCity && (
        <CityProfileList
          city={selectedCity}
          profiles={cityProfiles}
          onResetCity={() => setSelectedCity(null)}
        />
      )}
    </div>
  );
};

export default CitiesView;
