
import { useState } from "react";
import { avatarExtension } from "@/lib/avatarFileName";
import { useProfileContext } from "./context";
import { supabase } from "@/integrations/supabase/client";
import { v4 as uuidv4 } from "uuid";


export const useProfileForm = () => {
  const context = useProfileContext();
  const [uploadStatus, setUploadStatus] = useState<{
    phase: "idle" | "compressing" | "uploading";
    uploading: boolean;
    error: string | null;
  }>({
    phase: "idle",
    uploading: false,
    error: null,
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(context.form.avatar_url);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    let file = e.target.files?.[0];
    if (!file) return;

    // Check file size (generous limit — compression shrinks to ~200KB WebP)
    if (file.size > 50 * 1024 * 1024) {
      setUploadStatus({
        phase: "idle",
        uploading: false,
        error: "File too large. Please choose a photo under 50 MB.",
      });
      return;
    }

    setUploadStatus({ phase: "compressing", uploading: true, error: null });

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("User not authenticated");

      // Compress + resize to ~512px WebP so we can serve originals directly
      // (no paid Supabase image transformations).
      const { compressAvatar } = await import("@/lib/compressAvatar");
      file = await compressAvatar(file);

      setUploadStatus({ phase: "uploading", uploading: true, error: null });

      const userId = userData.user.id;
      const fileExt = avatarExtension(file);
      const fileName = `${userId}/${uuidv4()}.${fileExt}`;

      // Upload file to Supabase Storage
      const { error: uploadError, data } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          cacheControl: '31536000',
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;


      // Get the public URL
      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);
      
      if (!publicUrlData.publicUrl) throw new Error("Failed to get public URL");
      
      // Update the form state with the new avatar URL
      context.handleSelectChange("avatar_url", publicUrlData.publicUrl);
      setAvatarUrl(publicUrlData.publicUrl);
    } catch (error: any) {
      console.error("Error uploading avatar:", error);
      setUploadStatus({
        phase: "idle",
        uploading: false,
        error: error.message || "Failed to upload image",
      });
      return;
    } finally {
      setUploadStatus((prev) =>
        prev.error ? prev : { phase: "idle", uploading: false, error: null }
      );
    }
  };

  const handleRemoveAvatar = () => {
    context.handleSelectChange("avatar_url", null);
    setAvatarUrl(null);
  };

  const handleLookingForToggle = (option: string) => {
    const current = context.form.looking_for || [];
    const updated = current.includes(option)
      ? current.filter(o => o !== option)
      : [...current, option];
    context.handleSelectChange("looking_for", updated);
  };

  const handlePersonalityTagToggle = (tag: string) => {
    const currentTags = context.form.personality_tags || [];
    const updatedTags = currentTags.includes(tag)
      ? currentTags.filter(t => t !== tag)
      : [...currentTags, tag];
    
    context.handleSelectChange("personality_tags", updatedTags);
  };

  return {
    ...context,
    handleFileUpload,
    uploadStatus,
    avatarUrl,
    handleRemoveAvatar,
    handlePersonalityTagToggle,
    handleLookingForToggle,
  };
};
