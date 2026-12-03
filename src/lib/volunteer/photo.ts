// Owner: Megan (shared). Shrinks a photo in the browser, uploads it to the
// volunteer's own private folder, then saves. Only use in "use client" files.
import { createClient } from "@/lib/supabase/client";
import type { Result } from "./live-actions";

const bucket = "portal-photos";
const maxSide = 1600;

// Saving the picture as a new JPG also drops hidden details, such as where it
// was taken.
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No picture"))), "image/jpeg", 0.85),
  );
}

export async function withPhoto(file: File | null, save: (path?: string) => Promise<Result>): Promise<Result> {
  if (!file) return save();
  const supabase = createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return { error: "Please sign in again, then add your photo." };

  let small: Blob;
  try {
    small = await shrink(file);
  } catch {
    return { error: "We couldn't open that photo. Try a JPG or PNG, or take a new one." };
  }
  const path = `${data.claims.sub}/${crypto.randomUUID()}.jpg`;
  const upload = await supabase.storage.from(bucket).upload(path, small, { contentType: "image/jpeg" });
  if (upload.error) return { error: "We couldn't upload your photo. Check your internet and try again." };

  const result = await save(path);
  // Saving failed, so tidy up the photo we just uploaded.
  if (result.error) await supabase.storage.from(bucket).remove([path]);
  return result;
}
