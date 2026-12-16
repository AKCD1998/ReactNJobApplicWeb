import { getEnabledBranches } from "../../config/branches";
import { SALES_POSITION_LABEL } from "../../config/positions";

const SCHOOL_OPTIONS = [
  "มหาวิทยาลัยรังสิต (Rangsit University)",
  "มหาวิทยาลัยหัวเฉียวเฉลิมพระเกียรติ (Huachiew Chalermprakiet University)",
  "มหาวิทยาลัยสยาม (Siam University)",
  "มหาวิทยาลัยพายัพ (Payap University)",
  "มหาวิทยาลัยอีสเทิร์นเอเชีย (Eastern Asia University)",
  "มหาวิทยาลัยเวสเทิร์น (Western University)",
  "จุฬาลงกรณ์มหาวิทยาลัย (Chulalongkorn University)",
  "มหาวิทยาลัยมหิดล (Mahidol University)",
  "มหาวิทยาลัยเชียงใหม่ (Chiang Mai University)",
  "มหาวิทยาลัยสงขลานครินทร์ (Prince of Songkla University)",
  "มหาวิทยาลัยขอนแก่น (Khon Kaen University)",
  "มหาวิทยาลัยศิลปากร (Silpakorn University)",
  "มหาวิทยาลัยนเรศวร (Naresuan University)",
  "มหาวิทยาลัยศรีนครินทรวิโรฒ (Srinakharinwirot University)",
  "มหาวิทยาลัยมหาสารคาม (Mahasarakham University)",
  "มหาวิทยาลัยอุบลราชธานี (Ubon Ratchathani University)",
  "มหาวิทยาลัยบูรพา (Burapha University)",
  "มหาวิทยาลัยพะเยา (Phayao University)",
  "มหาวิทยาลัยธรรมศาสตร์ (Thammasat University)",
  "มหาวิทยาลัยวลัยลักษณ์ (Walailak University) (สำนักวิชา)",
];

const getBranchLabels = (role) =>
  getEnabledBranches(role).map((branch) => branch.label);

export const SALES_QUALIFICATIONS = [
  { text: "เพศหญิง อายุ 18–30 ปี", emphasis: true },
  { text: "วุฒิ ม.3 ขึ้นไป" },
  { text: "สามารถทำงานเป็นกะได้" },
  { text: "ยินดีรับผู้จบใหม่" },
  { text: "ไม่จำเป็นต้องมีประสบการณ์" },
];

export function getReferenceData(step) {
  const pharmBranchLabels = getBranchLabels("pharmacist");

  return (
    {
      sales: {
        title: SALES_POSITION_LABEL,
        sections: [
          {
            heading: "สถานที่ทำงาน",
            items: ["ศิริชัยเภสัช สาขา 005 · ถนนเอกชัย สมุทรสาคร"],
          },
          {
            heading: "รายได้และสวัสดิการ",
            items: [
              "รายวัน 400++ บาท",
              "รายได้รวม 11,500–15,000 บาท (หลังผ่านทดลองงาน)",
              "โบนัสประจำเดือน",
              "ประกันสังคม",
              "ประกันอุบัติเหตุ",
              "งานเลี้ยงประจำปี",
              "ลาพักร้อน 6 วันต่อปี ใช้ได้ตั้งแต่ปีแรกที่ทำงาน",
            ],
          },
          {
            heading: "คุณสมบัติ",
            items: SALES_QUALIFICATIONS.map(({ text, emphasis }) =>
              emphasis ? { text, className: "ref-item-emphasis" } : text
            ),
          },
        ],
        note: "ทราบผลทันทีหลังสัมภาษณ์",
        phone: "088-560-1056",
      },

      "pharm-full": {
        title: "เภสัชกรฟูลไทม์",
        sections: [
          {
            heading: "รับสมัครพนักงาน",
            items: pharmBranchLabels.length
              ? pharmBranchLabels
              : ["เภสัชกรฟูลไทม์"],
          },
          {
            heading: "รายได้และสวัสดิการ",
            items: ["รายได้ประจำ + อินเซนทีฟ", "สวัสดิการครบ"],
          },
          {
            heading: "คุณสมบัติ",
            items: ["มีใบประกอบวิชาชีพ", "ทำงานเป็นทีมได้ดี"],
          },
        ],
        note: "รู้ผลทันทีภายในวันสัมภาษณ์",
      },

      "pharm-part": {
        title: "เภสัชกรพาร์ทไทม์",
        sections: [
          {
            heading: "รับสมัครพนักงาน",
            items: pharmBranchLabels.length
              ? pharmBranchLabels
              : ["เภสัชกรพาร์ทไทม์"],
          },
          {
            heading: "รายได้และสวัสดิการ",
            items: ["ค่าตอบแทนรายชั่วโมง", "เลือกกะทำงานได้"],
          },
          {
            heading: "คุณสมบัติ",
            items: ["เหมาะกับผู้มีงานหลัก", "ยืดหยุ่นเวลาได้"],
          },
        ],
        note: "รู้ผลทันทีภายในวันสัมภาษณ์",
      },

      marketing: {
        title: "พนักงานการตลาดออนไลน์",
        sections: [
          {
            heading: "รับสมัครพนักงาน",
            items: ["พนักงานการตลาดออนไลน์ (Online Marketing Officer)"],
          },
          {
            heading: "รายได้และเวลาทำงาน",
            items: [
              "รายได้เริ่มต้น 500-600++ บาท/วัน",
              "รายได้เริ่มต้น 12,000++ เมื่อผ่านทดลองงาน",
              "เวลางาน 8.00 - 17.00 น. (หยุดเสาร์เว้นเสาร์ และวันอาทิตย์)",
            ],
          },
          {
            heading: "สวัสดิการ",
            items: ["ประกันสังคม", "กองทุนสำรองเลี้ยงชีพ", "โบนัส"],
          },
          {
            heading: "คุณสมบัติ",
            items: [
              "เพศชาย/หญิง อายุ 20-30 ปี",
              "วุฒิ ปวช. ขึ้นไป / ปริญญาตรี ทุกสาขา",
              "มีทักษะการขาย",
              "สามารถใช้โปรแกรม Canva, Illustrator, Photoshop, CapCut ฯลฯ",
              "มีความคิดสร้างสรรค์ เชี่ยวชาญด้านสื่อโฆษณา",
              "หากมีผลงาน สามารถแนบมาในใบสมัครได้เลย",
            ],
          },
          {
            heading: "หน้าที่ความรับผิดชอบ",
            items: [
              "ขายสินค้าผ่านช่องทางออนไลน์",
              "ทำสื่อการตลาด รูปภาพ และถ่ายทำ-ตัดต่อวิดีโอสร้างคอนเทนต์",
              "ทำกิจกรรมการตลาดทั้งภายในและภายนอกสถานที่",
              "งานอื่นๆ ตามที่ได้รับมอบหมาย",
            ],
          },
          {
            heading: "สถานที่ทำงาน",
            items: [
              "บริษัท เอสซี กรุ๊ป (1989) จำกัด (สำนักงานใหญ่)",
              "เลขที่ 19 หมู่ 2 ซอยบางแก้ว ต.บางแก้ว",
              "อ.เมือง จ.สมุทรสงคราม",
            ],
          },
        ],
        note: "",
      },
    }[step] || null
  );
}

export {
  SCHOOL_OPTIONS,
};
