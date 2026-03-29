import type { ChangeEvent } from "react";
import { supabase } from "@/utils/supabase/client";

export const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
  try {
    if (!event.target.files || event.target.files.length === 0) {
      throw new Error("You must select an image to upload.");
    }

    const file = event.target.files[0];
    const fileExt = file.name.split(".").pop();
    const fileName = `${Math.random()}.${fileExt}`;
    const filePath = `avatars/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    console.log("Uploaded avatar URL:", data.publicUrl);
  } catch (error) {
    console.error("Error uploading avatar:", error);
  }
};