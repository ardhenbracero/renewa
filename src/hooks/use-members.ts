import { useCallback, useEffect, useState } from "react";

import {
  addMember,
  deleteMember,
  getMembers,
  resetPaidForSubscription,
  setMemberPaid,
} from "@db/members";
import { recordCycle } from "@db/memberPayments";
import { getMemberPhotos } from "@db/memberPhotos";
import type { Member } from "@db/schema";
import {
  chooseMemberPhoto,
  cleanupUnusedMemberPhotos,
  removeMemberPhoto,
} from "@/utils/member-photos";
import { syncReminders } from "@/utils/notifications";
import { computeSplit } from "@/utils/split";

export function useMembers(subscriptionId: number, managerName: string) {
  const [members, setMembers] = useState<Member[]>([]);
  // name_key -> photo file, shared across subscriptions (see db/memberPhotos)
  const [photos, setPhotos] = useState<Record<string, string>>({});

  const refresh = useCallback(() => {
    setMembers(getMembers(subscriptionId));
    setPhotos(getMemberPhotos());
  }, [subscriptionId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addNewMember = useCallback(
    (name: string) => {
      // First member added: create the manager's own row so the split includes them
      if (getMembers(subscriptionId).length === 0) {
        addMember(subscriptionId, managerName.trim() || "You", true);
      }
      addMember(subscriptionId, name.trim(), false);
      refresh();
      syncReminders(); // month-end unpaid reminder follows paid flags
    },
    [subscriptionId, managerName, refresh],
  );

  const removeMember = useCallback(
    (id: number) => {
      deleteMember(id);
      const remaining = getMembers(subscriptionId);
      // Only the manager left means no split anymore: clear it
      if (remaining.length === 1 && remaining[0].isManager) {
        deleteMember(remaining[0].id);
      }
      cleanupUnusedMemberPhotos();
      refresh();
      syncReminders(); // month-end unpaid reminder follows paid flags
    },
    [subscriptionId, refresh],
  );

  const togglePaid = useCallback(
    (member: Member) => {
      setMemberPaid(member.id, !member.paid);
      refresh();
      syncReminders(); // month-end unpaid reminder follows paid flags
    },
    [refresh],
  );

  // A billing cycle ends (Renew or "Reset for next cycle"): save who paid to
  // Payment History, then mark everyone except the manager unpaid.
  const closeCycle = useCallback(
    (cycleDate: string, total: number, currency: string) => {
      const current = getMembers(subscriptionId);
      const others = current.filter((m) => !m.isManager);
      if (others.length > 0) {
        const { shares } = computeSplit(total, current);
        recordCycle(
          subscriptionId,
          cycleDate,
          currency,
          others.map((m) => ({
            name: m.name,
            paid: m.paid,
            shareAmount: shares[m.id] ?? 0,
          })),
        );
      }
      resetPaidForSubscription(subscriptionId);
      refresh();
      syncReminders(); // month-end unpaid reminder follows paid flags
    },
    [subscriptionId, refresh],
  );

  const choosePhoto = useCallback(
    async (name: string) => {
      if (await chooseMemberPhoto(name)) refresh();
    },
    [refresh],
  );

  const removePhoto = useCallback(
    (name: string) => {
      removeMemberPhoto(name);
      refresh();
    },
    [refresh],
  );

  return {
    members,
    photos,
    choosePhoto,
    removePhoto,
    addNewMember,
    removeMember,
    togglePaid,
    closeCycle,
    refresh,
  };
}
