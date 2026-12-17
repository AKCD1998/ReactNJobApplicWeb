import { useMemo, useRef, useState } from "react";
import {
  INITIAL_FORM,
  SALES_DEFAULTS,
  PHARM_DEFAULTS,
  MARKETING_DEFAULTS,
} from "../constants/formDefaults";
import { getReferenceData } from "../constants/options";
import { JOB_BRANCH } from "../../config/branches";
import { pdfError, photoError, submitApplication } from "../../config/applicationApi";
import {
  PHARM_POSITION_APPLIED,
  POSITION_IDS,
  POSITION_TYPES,
  getPositionRestrictionMessage,
  getEnabledPositionFromForm,
  getReferenceStepFromForm,
  hasEnabledPositionType,
  isPositionAllowedForSex,
  isPositionSelectionMissing,
} from "../../config/positions";

function buildPayload(form) {
  const activePositionType = getEnabledPositionFromForm(form)?.type || "";
  const isSales = activePositionType === POSITION_TYPES.SALES;
  const isPharmacist = activePositionType === POSITION_TYPES.PHARMACIST;
  const isMarketing = activePositionType === POSITION_TYPES.MARKETING;

  return {
    email: form.email.trim(),
    fullName: form.fullName.trim(),
    nickName: form.nickName.trim(),
    sex: form.sex,
    age: form.age.trim(),
    phone: form.phone.trim(),
    lineId: form.lineId.trim(),
    educationLevel: form.educationLevel,
    educationLevelOther:
      form.educationLevel === "อื่นๆโปรดระบุ" ? form.educationLevelOther.trim() : "",
    instituteName: form.instituteName.trim(),
    major: form.major.trim(),
    positionApplied: form.positionApplied,
    pharmacistType: isPharmacist ? form.pharmacistType : "",
    salesBranchPreference: isSales ? (form.salesBranchPreference || JOB_BRANCH) : "",
    availableStartDateSales: isSales ? form.availableStartDateSales : "",
    referralSourceSales: isSales ? form.referralSourceSales : "",
    referralOtherSales:
      isSales && form.referralSourceSales === "อื่นๆ" ? form.referralOtherSales.trim() : "",
    salesQualificationConsent: isSales ? form.salesQualificationConsent : "",
    availableStartDateMarketing: isMarketing ? form.availableStartDateMarketing : "",
    referralSourceMarketing: isMarketing ? form.referralSourceMarketing : "",
    referralOtherMarketing:
      isMarketing && form.referralSourceMarketing === "อื่นๆ" ? form.referralOtherMarketing.trim() : "",
    pharmacistBranchPreference: isPharmacist ? form.pharmacistBranchPreference : "",
    licenseNumber: isPharmacist ? form.licenseNumber.trim() : "",
    pharmacySchool: isPharmacist ? form.pharmacySchool : "",
    pharmacySchoolOther:
      isPharmacist && form.pharmacySchool === "อื่นๆ" ? form.pharmacySchoolOther.trim() : "",
    availableStartDatePharmacist: isPharmacist ? form.availableStartDatePharmacist : "",
    referralSourcePharmacist: isPharmacist ? form.referralSourcePharmacist : "",
    referralOtherPharmacist:
      isPharmacist && form.referralSourcePharmacist === "อื่นๆ"
        ? form.referralOtherPharmacist.trim()
        : "",
    ...(form.heightCm.trim() && { heightCm: form.heightCm.trim() }),
    ...(form.weightKg.trim() && { weightKg: form.weightKg.trim() }),
    ...(form.workExperience.trim() && { workExperience: form.workExperience.trim() }),
  };
}

function validateRequiredFields(form) {
  const errors = {};
  const fieldOrder = [];

  const addError = (name, message, fieldId) => {
    if (!errors[name]) {
      errors[name] = { message, fieldId };
      fieldOrder.push(name);
    }
  };

  if (!form.email.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
    addError("email", "กรุณากรอกข้อมูล", "email");
  }
  if (!form.fullName.trim()) addError("fullName", "กรุณากรอกข้อมูล", "fullName");
  if (!form.sex) addError("sex", "กรุณากรอกข้อมูล", "sex-group");
  if (!form.age.trim() || !/^\d{1,3}$/.test(form.age.trim())) {
    addError("age", "กรุณากรอกข้อมูล", "age");
  }
  for (const name of ["heightCm", "weightKg"]) {
    const value = form[name].trim();
    if (value && (!/^\d{1,3}(?:\.\d{1,2})?$/.test(value) || Number(value) <= 0)) {
      addError(name, "กรุณากรอกตัวเลขมากกว่า 0 และทศนิยมไม่เกิน 2 ตำแหน่ง", name);
    }
  }
  const phoneDigits = String(form.phone || "").replace(/\D/g, "");
  if (/[^\d ()-]/.test(form.phone) || !/^0\d{9}$/.test(phoneDigits)) {
    addError("phone", "กรุณากรอกข้อมูล", "phone");
  }
  if (!form.educationLevel) addError("educationLevel", "กรุณากรอกข้อมูล", "educationLevel");
  if (!form.instituteName.trim()) addError("instituteName", "กรุณากรอกข้อมูล", "instituteName");
  if (!form.major.trim()) addError("major", "กรุณากรอกข้อมูล", "major");
  const activePositionType = getEnabledPositionFromForm(form)?.type || "";
  if (isPositionSelectionMissing(form)) {
    const selectedId =
      form.positionApplied === PHARM_POSITION_APPLIED ? form.pharmacistType : form.positionApplied;
    addError(
      "positionApplied",
      getPositionRestrictionMessage(selectedId, form.sex) || "กรุณากรอกข้อมูล",
      "positionApplied-group"
    );
  }
  if (
    form.positionApplied === PHARM_POSITION_APPLIED &&
    hasEnabledPositionType(POSITION_TYPES.PHARMACIST) &&
    !form.pharmacistType
  ) {
    addError("pharmacistType", "กรุณากรอกข้อมูล", "pharmacistType-group");
  }

  if (activePositionType === POSITION_TYPES.PHARMACIST) {
    if (!form.pharmacistBranchPreference) {
      addError("pharmacistBranchPreference", "กรุณากรอกข้อมูล", "pharmacistBranchPreference-group");
    }
    if (!form.licenseNumber.trim()) addError("licenseNumber", "กรุณากรอกข้อมูล", "licenseNumber");
    if (!form.pharmacySchool) addError("pharmacySchool", "กรุณากรอกข้อมูล", "pharmacySchool");
    if (!form.availableStartDatePharmacist) {
      addError("availableStartDatePharmacist", "กรุณากรอกข้อมูล", "availableStartDatePharmacist");
    }
    if (!form.referralSourcePharmacist) {
      addError("referralSourcePharmacist", "กรุณากรอกข้อมูล", "referralSourcePharmacist-group");
    }
    if (form.referralSourcePharmacist === "อื่นๆ" && !form.referralOtherPharmacist.trim()) {
      addError("referralOtherPharmacist", "กรุณากรอกข้อมูล", "referralOtherPharmacist");
    }
  }

  if (activePositionType === POSITION_TYPES.SALES) {
    if (!form.availableStartDateSales) {
      addError("availableStartDateSales", "กรุณากรอกข้อมูล", "availableStartDateSales");
    }
    if (!form.referralSourceSales) {
      addError("referralSourceSales", "กรุณากรอกข้อมูล", "referralSourceSales-group");
    }
    if (form.referralSourceSales === "อื่นๆ" && !form.referralOtherSales.trim()) {
      addError("referralOtherSales", "กรุณากรอกข้อมูล", "referralOtherSales");
    }
    if (!form.salesQualificationConsent) {
      addError("salesQualificationConsent", "กรุณากรอกข้อมูล", "salesQualificationConsent-group");
    }
  }

  if (activePositionType === POSITION_TYPES.MARKETING) {
    if (!form.availableStartDateMarketing) {
      addError("availableStartDateMarketing", "กรุณากรอกข้อมูล", "availableStartDateMarketing");
    }
    if (!form.referralSourceMarketing) {
      addError("referralSourceMarketing", "กรุณากรอกข้อมูล", "referralSourceMarketing-group");
    }
    if (form.referralSourceMarketing === "อื่นๆ" && !form.referralOtherMarketing.trim()) {
      addError("referralOtherMarketing", "กรุณากรอกข้อมูล", "referralOtherMarketing");
    }
  }

  const firstKey = fieldOrder[0];
  const firstInvalidFieldId = firstKey ? errors[firstKey].fieldId : null;
  return { isValid: fieldOrder.length === 0, errors, firstInvalidFieldId };
}

export default function useJobApplicationForm() {
  const [isDark, setIsDark] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const [submitResult, setSubmitResult] = useState("");
  const sending = useRef(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [photo, setPhoto] = useState(null);
  const activePositionType = useMemo(
    () => getEnabledPositionFromForm(form)?.type || "",
    [form.positionApplied, form.pharmacistType]
  );

  const requiredValidation = useMemo(() => validateRequiredFields(form), [form]);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((p) => {
      const next = { ...p, [name]: value };
      if (name === "sex" && !isPositionAllowedForSex(next.positionApplied, value)) {
        next.positionApplied = "";
        next.pharmacistType = "";
        Object.assign(next, SALES_DEFAULTS, PHARM_DEFAULTS, MARKETING_DEFAULTS);
      }
      return next;
    });
    if (errors[name]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (name === "sex") {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.positionApplied;
        delete next.pharmacistType;
        delete next.availableStartDateSales;
        delete next.referralSourceSales;
        delete next.referralOtherSales;
        delete next.salesQualificationConsent;
        return next;
      });
      setStatus("");
    }
  }

  function onPositionChange(value) {
    setStatus("");
    const isSalesSelection = value === POSITION_IDS.SALES;
    const isMarketingSelection = value === POSITION_IDS.MARKETING;
    setErrors(prev => {
      const next = { ...prev };
      delete next.positionApplied;
      delete next.pharmacistType;
      delete next.availableStartDateSales;
      delete next.referralSourceSales;
      delete next.referralOtherSales;
      delete next.salesQualificationConsent;
      delete next.availableStartDatePharmacist;
      delete next.referralSourcePharmacist;
      delete next.referralOtherPharmacist;
      delete next.availableStartDateMarketing;
      delete next.referralSourceMarketing;
      delete next.referralOtherMarketing;
      delete next.pharmacistBranchPreference;
      delete next.licenseNumber;
      delete next.pharmacySchool;
      return next;
    });
    setForm(p => ({
      ...p,
      positionApplied: value,
      pharmacistType: value === PHARM_POSITION_APPLIED ? p.pharmacistType : "",
      ...SALES_DEFAULTS,
      ...(isSalesSelection ? {} : PHARM_DEFAULTS),
      ...(isMarketingSelection ? {} : MARKETING_DEFAULTS),
    }));
  }

  function onSelectPhoto(file) {
    const message = file ? photoError(file) : "";
    setPhoto(message ? null : file);
    setErrors((previous) => {
      const next = { ...previous };
      delete next.photo;
      if (message) next.photo = { message };
      return next;
    });
  }

  function onPharmacistTypeChange(value) {
    setStatus("");
    setErrors(prev => {
      const next = { ...prev };
      delete next.pharmacistType;
      return next;
    });
    setForm(p => ({ ...p,
      pharmacistType: value,
       ...PHARM_DEFAULTS,
      }));
  }

  async function onSubmit(e) {
    e.preventDefault();

    if (sending.current) return;

    if (!requiredValidation.isValid) {
      setErrors(requiredValidation.errors);
      setStatus("กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน");
      setSubmitResult("");

      const targetId = requiredValidation.firstInvalidFieldId;
      if (targetId) {
        requestAnimationFrame(() => {
          const target = document.getElementById(targetId);
          if (!target) return;
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          const focusable = target.matches("input, select, textarea, button")
            ? target
            : target.querySelector("input, select, textarea, button");
          focusable?.focus();
        });
      }
      return;
    }

    setStatus("");
    setErrors({});
    setSubmitResult("");
    sending.current = true;
    setIsSubmitting(true);

    try {
      const file = e.target.elements.resume?.files?.[0];
      const invalid = await pdfError(file);
      if (invalid) {
        setErrors({ resume: { message: invalid } });
        return;
      }
      await submitApplication({ payload: buildPayload(form), file, photo });
      setStatus("ส่งใบสมัครเรียบร้อยแล้ว");
      setSubmitResult("success");
    } catch (error) {
      setStatus(error.message || "เกิดข้อผิดพลาดในการส่งข้อมูล กรุณาลองใหม่อีกครั้ง");
      setSubmitResult("error");
    } finally {
      sending.current = false;
      setIsSubmitting(false);
    }
  }

  function resetForm() {
    setForm(INITIAL_FORM);
    setPhoto(null);
    setErrors({});
    setStatus("");
    setSubmitResult("");
    setIsSubmitting(false);
  }
  const referenceStep = getReferenceStepFromForm(form);
  const referenceData = getReferenceData(referenceStep);

  return {
    isDark, setIsDark,
    isSubmitting, setIsSubmitting,
    form, setForm,
    photo,
    status,
    submitResult,
    activePositionType,
    errors,
    referenceData,
    handlers: {
      onChange,
      onSelectPhoto,
      onPositionChange,
      onPharmacistTypeChange,
      onSubmit,
      resetForm,
    },
  };
}
