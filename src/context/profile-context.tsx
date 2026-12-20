import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  chooseProfilePhoto,
  loadProfilePhoto,
  profilePhotoUri,
  removeProfilePhoto,
} from "@/utils/profile-photo";

const NAME_KEY = "profile:name";
const ONBOARDED_KEY = "profile:onboarded";

type ProfileContextValue = {
  loaded: boolean;
  onboarded: boolean;
  name: string;
  completeOnboarding: (name: string) => Promise<void>;
  updateName: (name: string) => Promise<void>;
  // Your photo (Personal Details); also used on your Family Sharing row
  photoUri: string | undefined;
  choosePhoto: () => Promise<void>;
  removePhoto: () => Promise<void>;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [name, setName] = useState("");
  const [photoFile, setPhotoFile] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [savedName, savedFlag] = await Promise.all([
          AsyncStorage.getItem(NAME_KEY),
          AsyncStorage.getItem(ONBOARDED_KEY),
        ]);
        setName(savedName ?? "");
        setOnboarded(savedFlag === "true");
        setPhotoFile(await loadProfilePhoto());
      } catch (e) {
        console.warn("Failed to load profile", e);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  async function completeOnboarding(newName: string) {
    const trimmed = newName.trim();
    try {
      await AsyncStorage.multiSet([
        [NAME_KEY, trimmed],
        [ONBOARDED_KEY, "true"],
      ]);
    } catch (e) {
      console.warn("Failed to save profile", e);
    }
    setName(trimmed);
    setOnboarded(true);
  }

  async function updateName(newName: string) {
    const trimmed = newName.trim();
    try {
      await AsyncStorage.setItem(NAME_KEY, trimmed);
    } catch (e) {
      console.warn("Failed to save name", e);
    }
    setName(trimmed);
  }

  async function choosePhoto() {
    try {
      const file = await chooseProfilePhoto(photoFile);
      if (file) setPhotoFile(file);
    } catch (e) {
      console.warn("Failed to save profile photo", e);
    }
  }

  async function removePhoto() {
    try {
      await removeProfilePhoto(photoFile);
    } catch (e) {
      console.warn("Failed to remove profile photo", e);
    }
    setPhotoFile(null);
  }

  return (
    <ProfileContext.Provider
      value={{
        loaded,
        onboarded,
        name,
        completeOnboarding,
        updateName,
        photoUri: photoFile ? profilePhotoUri(photoFile) : undefined,
        choosePhoto,
        removePhoto,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used inside ProfileProvider");
  return ctx;
}
