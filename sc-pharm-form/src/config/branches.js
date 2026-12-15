export const JOB_BRANCH = "005";
export const BRANCHES = [{ id: JOB_BRANCH, label: "สาขาถนนเอกชัยสมุทรสาคร" }];

export function getEnabledBranchIds(role) {
  return role === "pharmacist" || role === "sales" ? [JOB_BRANCH] : [];
}

export function getEnabledBranches(role) {
  return getEnabledBranchIds(role).length ? BRANCHES : [];
}
