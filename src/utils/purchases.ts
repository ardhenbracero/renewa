import Constants, { ExecutionEnvironment } from "expo-constants";
import { Alert } from "react-native";

// The only place that talks to the App Store, through StoreKit via `expo-iap`
// (not RevenueCat, which sends purchase data to its servers and would break
// "on-device only"). Purchases go between the phone and Apple; Renewa has no
// server and never sees payment details.
//
// Expo Go has no StoreKit module, so expo-iap is loaded lazily and never in
// Expo Go, where purchases are simulated with an Alert instead. Real purchases
// need a development build or TestFlight (both use Apple's sandbox).

export const PRO_PRODUCT_ID = "renewa.pro.lifetime";

const IN_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

type Iap = typeof import("expo-iap");
let connecting: Promise<Iap> | null = null;

// Opens the StoreKit connection once and reuses it
function getIap(): Promise<Iap> {
  if (!connecting) {
    connecting = (async () => {
      const iap: Iap = require("expo-iap");
      await iap.initConnection();
      return iap;
    })().catch((e) => {
      connecting = null; // allow a retry next time
      throw e;
    });
  }
  return connecting;
}

// Apple's localized price (e.g. "₱199.00"), or null if it can't be loaded
export async function getProPrice(): Promise<string | null> {
  if (IN_EXPO_GO) return null;
  try {
    const iap = await getIap();
    const products = (await iap.fetchProducts({
      skus: [PRO_PRODUCT_ID],
      type: "in-app",
    })) as { id: string; displayPrice: string }[] | null;
    return products?.find((p) => p.id === PRO_PRODUCT_ID)?.displayPrice ?? null;
  } catch (e) {
    console.warn("Failed to load Pro price", e);
    return null;
  }
}

// Returns true when Pro should be unlocked
export async function purchasePro(): Promise<boolean> {
  if (IN_EXPO_GO) return confirmTestPurchase("Unlock Renewa Pro?");

  let iap: Iap;
  try {
    iap = await getIap();
  } catch (e) {
    console.warn("StoreKit connection failed", e);
    showStoreError(e);
    return false;
  }

  // StoreKit can only sell a product it has loaded. If Apple returns nothing
  // (Paid Apps agreement not active, wrong product ID), say so up front.
  try {
    const products = (await iap.fetchProducts({
      skus: [PRO_PRODUCT_ID],
      type: "in-app",
    })) as { id: string }[] | null;
    if (!products?.some((p) => p.id === PRO_PRODUCT_ID)) {
      showUnavailable();
      return false;
    }
  } catch (e) {
    showStoreError(e);
    return false;
  }

  // The result arrives through the listeners, not requestPurchase's return
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const subs: { remove: () => void }[] = [];
    const settle = (ok: boolean) => {
      if (settled) return;
      settled = true;
      subs.forEach((s) => s.remove());
      resolve(ok);
    };

    subs.push(
      iap.purchaseUpdatedListener(async (purchase) => {
        if (purchase.productId !== PRO_PRODUCT_ID) return;
        if (purchase.purchaseState === "pending") {
          // Ask to Buy: a parent must approve. Unlocks on a later launch.
          Alert.alert(
            "Waiting for approval",
            "Renewa Pro will unlock once the purchase is approved.",
          );
          settle(false);
          return;
        }
        // Non-consumable: finish it so StoreKit stops replaying it
        await iap
          .finishTransaction({ purchase, isConsumable: false })
          .catch((e) => console.warn("finishTransaction failed", e));
        settle(true);
      }),
    );

    subs.push(
      iap.purchaseErrorListener((error) => {
        if (!iap.isUserCancelledError(error)) showStoreError(error);
        settle(false);
      }),
    );

    iap
      .requestPurchase({
        request: { apple: { sku: PRO_PRODUCT_ID } },
        type: "in-app",
      })
      .catch((e) => {
        if (!iap.isUserCancelledError(e)) showStoreError(e);
        settle(false);
      });
  });
}

// Returns true when a previous Pro purchase was found (Restore Purchases)
export async function restorePurchases(): Promise<boolean> {
  if (IN_EXPO_GO) return confirmTestPurchase("Restore Renewa Pro?");
  try {
    const iap = await getIap();
    await iap.restorePurchases();
    if (await ownsPro(iap)) return true;
    Alert.alert(
      "No purchase found",
      "This Apple ID hasn't bought Renewa Pro yet.",
    );
    return false;
  } catch (e) {
    console.warn("Restore failed", e);
    showStoreError(e);
    return false;
  }
}

// Silent check on launch: unlocks after reinstalling, on a new phone with the
// same Apple ID, or when an Ask to Buy request was approved. Never shows UI.
export async function hasProEntitlement(): Promise<boolean> {
  if (IN_EXPO_GO) return false;
  try {
    return await ownsPro(await getIap());
  } catch {
    return false; // offline or StoreKit unavailable: keep the cached state
  }
}

async function ownsPro(iap: Iap): Promise<boolean> {
  const purchases = await iap.getAvailablePurchases();
  return (purchases ?? []).some((p) => p.productId === PRO_PRODUCT_ID);
}

function showStoreError(error?: unknown) {
  Alert.alert(
    "Couldn't reach the App Store",
    "Check your connection and try again." + devDetails(error),
  );
}

function showUnavailable() {
  Alert.alert(
    "Renewa Pro isn't available right now",
    "Please try again later." +
      (__DEV__
        ? `\n\n[dev] App Store returned no product for "${PRO_PRODUCT_ID}". ` +
          "Check the Paid Apps agreement is Active and the product ID matches."
        : ""),
  );
}

// Development builds only: Apple's error code and message, since the phone
// has no console. Never shown to App Store users.
function devDetails(error: unknown): string {
  if (!__DEV__ || !error) return "";
  const e = error as { code?: string; message?: string };
  return `\n\n[dev] ${e.code ?? "no code"}: ${e.message ?? String(error)}`;
}

// Expo Go only: simulates the App Store so the flow can be tested
function confirmTestPurchase(title: string): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(title, "Test mode: no real payment is made.", [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: "Unlock", onPress: () => resolve(true) },
    ]),
  );
}
