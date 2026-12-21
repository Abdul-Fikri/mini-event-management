/**
 * Load an event's committee roster scoped to `groupId` and `eventId`.
 * Separates `activeMembers` (members currently in `event_members`, safe for
 * PIC/assignee/recorder dropdowns) from `members` (union with optional
 * `historicalMemberIds` so historical names remain readable in cards/history).
 */
export async function getEventRoster({
  supabase,
  eventId,
  groupId,
  assignments = null,
  historicalMemberIds = [],
  errorMessage = "Gagal memuat daftar panitia event.",
}) {
  let assignmentRows = assignments;

  if (assignmentRows === null) {
    const { data, error: assignmentError } = await supabase
      .from("event_members")
      .select("member_id")
      .eq("event_id", eventId)
      .eq("group_id", groupId);

    if (assignmentError) {
      throw new Error(errorMessage);
    }
    assignmentRows = data ?? [];
  }

  const activeMemberIds = [
    ...new Set((assignmentRows ?? []).map((item) => item?.member_id).filter(Boolean)),
  ];
  const normalizedHistoricalIds = [
    ...new Set((historicalMemberIds ?? []).filter(Boolean)),
  ];
  const allMemberIds = [
    ...new Set([...activeMemberIds, ...normalizedHistoricalIds]),
  ];

  if (allMemberIds.length === 0) {
    return {
      activeMemberIds: [],
      activeMembers: [],
      members: [],
    };
  }

  const { data: memberRows, error: memberError } = await supabase
    .from("members")
    .select("id,full_name")
    .eq("group_id", groupId)
    .in("id", allMemberIds)
    .order("full_name");

  if (memberError) {
    throw new Error(errorMessage);
  }

  const members = [...(memberRows ?? [])].sort((a, b) =>
    String(a.full_name ?? "").localeCompare(String(b.full_name ?? ""), "id-ID")
  );
  const activeIdSet = new Set(activeMemberIds);
  const activeMembers = members.filter((member) => activeIdSet.has(member.id));

  return {
    activeMemberIds,
    activeMembers,
    members,
  };
}
