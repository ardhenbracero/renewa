import db from "./database";

// Photos are matched by name, so "Ana" on Netflix and "ana " on Spotify share
// one photo. Case and extra spaces are ignored.
export function photoKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

// name_key -> file name (inside documents/member-photos/)
export function getMemberPhotos(): Record<string, string> {
  const rows = db.getAllSync<{ name_key: string; file: string }>(
    "SELECT name_key, file FROM member_photos",
  );
  return Object.fromEntries(rows.map((r) => [r.name_key, r.file]));
}

export function getMemberPhotoFile(name: string): string | null {
  const row = db.getFirstSync<{ file: string }>(
    "SELECT file FROM member_photos WHERE name_key = ?",
    [photoKey(name)],
  );
  return row?.file ?? null;
}

export function setMemberPhotoFile(name: string, file: string) {
  db.runSync(
    `INSERT OR REPLACE INTO member_photos (name_key, file, updated_at)
     VALUES (?, ?, ?)`,
    [photoKey(name), file, new Date().toISOString()],
  );
}

export function deleteMemberPhotoRow(nameKey: string) {
  db.runSync("DELETE FROM member_photos WHERE name_key = ?", [nameKey]);
}
