import { Directory, File, Paths } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";

import { getAllMemberNames } from "@db/members";
import {
  deleteMemberPhotoRow,
  getMemberPhotoFile,
  getMemberPhotos,
  photoKey,
  setMemberPhotoFile,
} from "@db/memberPhotos";

// Family Sharing member photos. Picked with the iOS photo picker, cropped
// square, and copied into Renewa's own documents folder so they never leave
// the phone and still show if the original is deleted from Photos. The
// database stores only the file name: the documents path changes between
// app updates, so full URIs are built at render time.
const DIR = "member-photos";

function photoDir(): Directory {
  const dir = new Directory(Paths.document, DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export function memberPhotoUri(file: string): string {
  return new File(Paths.document, DIR, file).uri;
}

function deleteFileQuietly(file: string) {
  try {
    const f = new File(Paths.document, DIR, file);
    if (f.exists) f.delete();
  } catch (e) {
    console.warn("Failed to delete member photo", e);
  }
}

// iOS photo picker with a square crop; null when cancelled.
// Also used for your own photo (utils/profile-photo.ts).
export async function pickSquarePhoto(): Promise<File | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.6,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  return new File(result.assets[0].uri);
}

// Returns true when a new photo was saved for this name
export async function chooseMemberPhoto(name: string): Promise<boolean> {
  const source = await pickSquarePhoto();
  if (!source) return false;

  const ext = source.extension || ".jpg";
  const file = `${Date.now()}${ext}`; // new name each time: no stale image cache
  await source.copy(new File(photoDir(), file));

  const previous = getMemberPhotoFile(name);
  setMemberPhotoFile(name, file);
  if (previous) deleteFileQuietly(previous);
  return true;
}

export function removeMemberPhoto(name: string) {
  const previous = getMemberPhotoFile(name);
  deleteMemberPhotoRow(photoKey(name));
  if (previous) deleteFileQuietly(previous);
}

// Drops photos whose name no longer belongs to any member (after removing a
// member or deleting a subscription), so old photos don't pile up.
export function cleanupUnusedMemberPhotos() {
  try {
    const inUse = new Set(getAllMemberNames().map(photoKey));
    for (const [key, file] of Object.entries(getMemberPhotos())) {
      if (!inUse.has(key)) {
        deleteMemberPhotoRow(key);
        deleteFileQuietly(file);
      }
    }
  } catch (e) {
    console.warn("Member photo cleanup failed", e);
  }
}
