export const POSITION_TYPES = {
  SALES: "sales",
  PHARMACIST: "pharmacist",
  MARKETING: "marketing",
};

export const POSITION_IDS = {
  SALES: "พนักงานขายหน้าร้าน",
  MARKETING: "พนักงานการตลาดออนไลน์ (Online Marketing Officer)",
  PHARM_FULL: "เภสัชกรฟูลไทม์",
  PHARM_PART: "เภสัชกรพาร์ทไทม์",
};

export const PHARM_POSITION_APPLIED = "เภสัชกร";
export const SALES_ALLOWED_SEXES = ["หญิง"];
export const SALES_POSITION_LABEL = "พนักงานขายประจำร้านยา";

export const POSITIONS = [
  {
    id: POSITION_IDS.SALES,
    code: "sales",
    label: SALES_POSITION_LABEL,
    type: POSITION_TYPES.SALES,
    note: "(รับสมัครเฉพาะเพศหญิงเท่านั้น)",
  },
  {
    id: POSITION_IDS.MARKETING,
    code: "marketing",
    label: "พนักงานการตลาดออนไลน์ (Online Marketing Officer)",
    type: POSITION_TYPES.MARKETING,
  },
  {
    id: POSITION_IDS.PHARM_FULL,
    code: "pharm-full",
    label: "เภสัชกรฟูลไทม์",
    type: POSITION_TYPES.PHARMACIST,
    note: "(เฉพาะผู้สำเร็จการศึกษา ปริญญาตรี เภสัชศาสตรบัณฑิต (ภ.บ.) เท่านั้น)",
  },
  {
    id: POSITION_IDS.PHARM_PART,
    code: "pharm-part",
    label: "เภสัชกรพาร์ทไทม์",
    type: POSITION_TYPES.PHARMACIST,
    note: "(เฉพาะผู้สำเร็จการศึกษา ปริญญาตรี เภสัชศาสตรบัณฑิต (ภ.บ.) เท่านั้น)",
  },
];

const POSITION_BY_ID = POSITIONS.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

let openPositions = new Set();

export function setOpenPositions(codes) {
  openPositions = new Set(codes);
}

export function getEnabledPositions() {
  return POSITIONS.filter((item) => openPositions.has(item.code));
}

export function hasEnabledPositions() {
  return getEnabledPositions().length > 0;
}

export function hasEnabledPositionType(type) {
  return getEnabledPositions().some((item) => item.type === type);
}

export function getPositionById(id) {
  if (!id) return null;
  return POSITION_BY_ID[id] || null;
}

export function getEnabledPositionById(id) {
  const position = getPositionById(id);
  return position && openPositions.has(position.code) ? position : null;
}

export function getSelectedPositionId(form) {
  if (!form?.positionApplied) return "";
  if (form.positionApplied === PHARM_POSITION_APPLIED) {
    return form.pharmacistType || "";
  }
  return form.positionApplied;
}

export function getEnabledPositionFromForm(form) {
  const selectedId = getSelectedPositionId(form);
  return getEnabledPositionById(selectedId);
}

export function isPositionAllowedForSex(positionId, sex) {
  if (!positionId) return true;
  if (!sex) return true;
  if (positionId === POSITION_IDS.SALES) {
    return SALES_ALLOWED_SEXES.includes(sex);
  }
  return true;
}

export function getPositionRestrictionMessage(positionId, sex) {
  if (isPositionAllowedForSex(positionId, sex)) return "";
  if (positionId === POSITION_IDS.SALES) {
    return `ตำแหน่ง${SALES_POSITION_LABEL}รับสมัครเฉพาะเพศหญิงเท่านั้น`;
  }
  return "";
}

export function isPositionSelectionMissing(form) {
  if (!hasEnabledPositions()) return false;
  if (!form?.positionApplied) return true;

  if (form.positionApplied === PHARM_POSITION_APPLIED) {
    if (!hasEnabledPositionType(POSITION_TYPES.PHARMACIST)) return true;
    if (!form.pharmacistType) return false;
  }

  const selected = getEnabledPositionFromForm(form);
  if (!selected) return true;
  return !isPositionAllowedForSex(selected.id, form.sex);
}

export function resolveSelectionToFormValues(selectedId) {
  const selected = getPositionById(selectedId);
  if (!selected) return null;

  if (selected.type === POSITION_TYPES.PHARMACIST) {
    return {
      positionApplied: PHARM_POSITION_APPLIED,
      pharmacistType: selected.id,
    };
  }

  return {
    positionApplied: selected.id,
    pharmacistType: "",
  };
}

export function getReferenceStepFromPosition(position) {
  if (!position) return "";

  if (position.type === POSITION_TYPES.SALES) return "sales";
  if (position.type === POSITION_TYPES.MARKETING) return "marketing";
  if (position.id === POSITION_IDS.PHARM_FULL) return "pharm-full";
  if (position.id === POSITION_IDS.PHARM_PART) return "pharm-part";

  return "";
}

export function getReferenceStepFromForm(form) {
  return getReferenceStepFromPosition(getEnabledPositionFromForm(form));
}
