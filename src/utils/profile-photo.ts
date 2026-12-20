import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";

import { getManagerNames } from "@db/members";
import { getMemberPhotoFile } from "@db/memberPhotos";
import { memberPhotoUri, pickSquarePhoto } from "@/utils/member-photos";

// Your own photo, set in Settings > Personal Details. Shown on the profile
// card and on your "You" (manager) row in every Family Sharing plan.
// Stored like member photos: a copy in Renewa's documents folder, with only
// the file name saved (AsyncStorage), since the documents path can change
// between updates. "" means you removed it; missing means never set.
const KEY = "profile:photo";
const DIR = "profile-photo";

function photoDir(): Directory {
  const dir = new Directory(Paths.document, DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export function profilePhotoUri(file: string): string {
  return new File(Paths.document, DIR, file).uri;
}

function deleteQuietly(file: string) {
  try {
    const f = new File(Paths.document, DIR, file);
    if (f.exists) f.delete();
  } catch (e) {
    console.warn("Failed to delete profile photo", e);
  }
}

async function save(source: File): Promise<string> {
  const file = `${Date.now()}${source.extension || ".jpg"}`; // fresh name: no stale cache
  await source.copy(new File(photoDir(), file));
  await AsyncStorage.setItem(KEY, file);
  return file;
}

// Returns the saved file name, or null. Before 1.5 your photo was set on
// your manager row in Family Sharing; the first time, that photo is reused.
export async function loadProfilePhoto(): Promise<string | null> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved !== null) return saved || null;
    for (const name of getManagerNames()) {
      const old = getMemberPhotoFile(name);
      if (old) {
        const source = new File(memberPhotoUri(old));
        if (source.exists) return await save(source);
      }
    }
    await AsyncStorage.setItem(KEY, "");
  } catch (e) {
    console.warn("Failed to load profile photo", e);
  }
  return null;
}

// Returns the new file name, or null when cancelled
export async function chooseProfilePhoto(
  previous: string | null,
): Promise<string | null> {
  const source = await pickSquarePhoto();
  if (!source) return null;
  const file = await save(source);
  if (previous) deleteQuietly(previous);
  return file;
}

export async function removeProfilePhoto(previous: string | null) {
  await AsyncStorage.setItem(KEY, "");
  if (previous) deleteQuietly(previous);
}
