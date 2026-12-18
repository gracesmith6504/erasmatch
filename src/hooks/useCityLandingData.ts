import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface CityStats {
  studentCount: number;
  universityCount: number;
  universities: { name: string; country: string | null }[];
  avatars: string[];
  loading: boolean;
}

export const useCityLandingData = (cityName: string): CityStats => {
  const [studentCount, setStudentCount] = useState(0);
  const [universityCount, setUniversityCount] = useState(0);
  const [universities, setUniversities] = useState<{ name: string; country: string | null }[]>([]);
  const [avatars, setAvatars] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!cityName) return;
    // Start clean for each city, and ignore answers for a city we've left.
    let alive = true;
    setStudentCount(0);
    setUniversityCount(0);
    setUniversities([]);
    setAvatars([]);
    setLoading(true);

    const fetchData = async () => {
      const [statsResult, unisResult, avatarsResult] = await Promise.all([
        supabase.rpc("get_city_stats", { _city_name: cityName }),
        supabase
          .from("universities")
          .select("name, country")
          .eq("city", cityName)
          .order("name"),
        supabase.rpc("get_city_preview_avatars", { _city_name: cityName }),
      ]);
      if (!alive) return;

      if (statsResult.data && statsResult.data.length > 0) {
        setStudentCount(Number(statsResult.data[0].student_count));
        setUniversityCount(Number(statsResult.data[0].university_count));
      }
      if (unisResult.data) setUniversities(unisResult.data);
      if (avatarsResult.data) {
        setAvatars(avatarsResult.data.map((r: { avatar_url: string }) => r.avatar_url).filter(Boolean));
      }
      setLoading(false);
    };

    fetchData();
    return () => {
      alive = false;
    };
  }, [cityName]);

  return { studentCount, universityCount, universities, avatars, loading };
};
