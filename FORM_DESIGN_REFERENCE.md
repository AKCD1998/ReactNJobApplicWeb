# FORM_DESIGN_REFERENCE.md
# คู่มืออ้างอิง Design System — SC Pharmacy Job Application Form
> ใช้เป็นเอกสาร reference สำหรับสร้าง SC CRM Member Registration Form
> วันที่สกัดข้อมูล: 2026-06-17

---

## ภาพรวม Project

| หัวข้อ | รายละเอียด |
|--------|-----------|
| Tech Stack | React 19.2.0 + Vite |
| Styling Approach | Vanilla CSS + CSS Custom Properties (CSS Variables) |
| ไม่ใช้ CSS Framework | ไม่มี Tailwind, Bootstrap, MUI, Styled-components |
| Font | Google Fonts: Roboto + Noto Sans Thai |
| Theme Support | Light Mode / Dark Mode (toggle ด้วย class `.theme-dark`) |

**CSS Files หลัก:**
- `src/index.css` — Global styles, CSS variables, theming, component styles
- `src/App.css` — Minimal (#root sizing เท่านั้น)
- `src/pages/apply.css` — Entry page + CV upload page

---

## Color Tokens

### Light Mode (Default)
| Token | Value | การใช้งาน |
|-------|-------|----------|
| `--accent` | `#2612ff` | Primary color — ปุ่ม, focus border, link, highlight |
| `--bg` | `#dfe6ff` | พื้นหลัง page |
| `--card` | `#ffffff` | พื้นหลัง card/container หลัก |
| `--section-bg` | `#ffffff` | พื้นหลัง section block ภายใน card |
| `--text` | `#1b1f3b` | ข้อความหลัก (dark blue-black) |
| `--muted` | `#6b6f85` | ข้อความรอง, placeholder hint |
| `--border` | `#e3e6f2` | เส้นกรอบ card, block, input |
| `--input` | `#cfd5e5` | เส้นใต้ input (border-bottom) |
| `--shadow` | `0 18px 40px rgba(20, 24, 60, 0.18)` | เงา card หลัก |

### Dark Mode
| Token | Value |
|-------|-------|
| `--bg` | `#13162e` |
| `--card` | `#1a1f3d` |
| `--section-bg` | `#1f2547` |
| `--text` | `#f6f7ff` |
| `--muted` | `#b9bed8` |
| `--border` | `#2c335a` |
| `--input` | `#4a527b` |
| `--shadow` | `0 18px 40px rgba(6, 8, 20, 0.5)` |

### Semantic / Fixed Colors (ไม่ใช่ CSS Variable)
| Token | Value | การใช้งาน |
|-------|-------|----------|
| Error | `#e53935` | border invalid, error text |
| Error Emphasis | `#d93025` | required star `*`, emphasis text |
| Error Background | `rgba(198, 40, 40, 0.08)` | พื้นหลัง error box |
| Error Ring | `rgba(229, 57, 53, 0.15)` | box-shadow เมื่อ input invalid |
| Success | `#27ae60` | success icon, success state |
| Success Background | `rgba(39, 174, 96, 0.12)` | พื้นหลัง success icon |

### Page-Specific Colors
**Entry Page (หน้าเลือกวิธียื่นใบสมัคร):**
| Usage | Value |
|-------|-------|
| CV Card border | `#1c5ed0` |
| CV Card background | `#f3f7ff` |
| Form Card border | `#f28a21` |
| Form Card background | `#fff7ef` |
| CV Button | `#2cad2f` (green) |
| Form Button | `#1c63c8` (dark blue) |

**CV Upload Page:**
| Usage | Value |
|-------|-------|
| Dropzone border idle | `#9eb2ee` |
| Dropzone border active | `#3556ff` |
| Dropzone background active | `rgba(53, 86, 255, 0.08)` |
| Submit button | `#1f3bff` |
| Change/Back link | `#3556ff` |

### Gradient Backgrounds
```css
/* Entry Page background */
background:
  radial-gradient(circle at 15% 10%, rgba(255, 236, 217, 0.7), transparent 50%),
  radial-gradient(circle at 90% 0%, rgba(209, 226, 255, 0.8), transparent 55%),
  linear-gradient(180deg, #f7f9ff 0%, #eef2ff 100%);

/* Form Page background */
background: radial-gradient(circle at top right, #f1f4ff 0%, var(--bg) 60%);

/* Form Banner (top of card) */
background: linear-gradient(120deg, rgba(38, 18, 255, 0.95), rgba(160, 182, 255, 0.9));

/* Reference Card placeholder image */
background: linear-gradient(120deg, rgba(38, 18, 255, 0.9), rgba(140, 158, 255, 0.9));
```

> **หมายเหตุสำหรับ CRM Form:** สีหลักของ SC คือ `#2612ff` (navy-blue ออกม่วง) ถ้า branding ของ SC Pharmacy ใช้สีอื่น (เช่น สีเขียวเภสัช) ให้ override `--accent` ก็เพียงพอ เนื่องจาก design system นี้ผูก accent color กับ variable เดียว

---

## Spacing Tokens

### Page-Level Spacing
| Breakpoint | Padding (top / sides / bottom) |
|------------|-------------------------------|
| Desktop | `28px / 16px / 56px` |
| Mobile (≤640px) | `40px / 16px / 56px` |

### Card Spacing
| Component | Padding |
|-----------|---------|
| Form body (inside card) | `24px 28px 32px` |
| Form body mobile | `20px 18px 26px` |
| Question block | `16px 18px 14px` |
| Reference card body | `16px 18px 18px` |
| Status card | `28px` (uniform) |

### Gap Spacing
| Context | Gap |
|---------|-----|
| Form grid (between question blocks) | `14px` |
| Inside question block | `8px` |
| Form body sections | `18px` |
| Two-column layout | `16px` |
| Label + required star | `6px` |
| Option items (radio/checkbox) | `8px` |
| Reference card body items | `12px` |
| Submit row | `12px` |
| Input / field columns | `6px` |

### Input Spacing
| Element | Value |
|---------|-------|
| Text input padding | `8px 2px` (bottom-border only style) |
| Select padding | `8px 10px` |
| Textarea padding | `10px 12px` |

---

## Typography Tokens

### Font Stack
```css
font-family: "Roboto", "Noto Sans Thai", system-ui, -apple-system, "Segoe UI", sans-serif;
```
> **หมายเหตุ:** Noto Sans Thai รองรับภาษาไทยได้ดี เหมาะมากสำหรับ CRM form ที่ต้องรองรับชื่อไทย

### Font Scale
| Element | Size | Weight | หมายเหตุ |
|---------|------|--------|---------|
| Main title (h1) | `clamp(24px, 3.2vw, 32px)` | 700 | Responsive |
| Entry page title | `clamp(28px, 3.5vw, 40px)` | 700 | Responsive |
| CV page title | `clamp(24px, 3vw, 34px)` | 700 | Responsive |
| Entry card heading | `22px` | 700 | |
| Section title | `15px` | 700 | uppercase, letter-spacing: 1px |
| Field label | `14px` | 600 | |
| Body / Input text | `15px` | 400 | |
| Subtitle / muted text | `14px` | 400 | color: `--muted` |
| List item | `14px` | 400 | |
| Error message | `12px` | 400 | color: `#e53935` |
| Hint / meta text | `12px` | 400 | color: `--muted` |
| Required note | `12px` | 400 | color: red |

### Text Rendering
```css
line-height: 1.5;
text-rendering: optimizeLegibility;
-webkit-font-smoothing: antialiased;
```

---

## Border Radius Tokens

| Component | Radius |
|-----------|--------|
| Form Card (main container) | `18px` |
| Question block | `12px` |
| Entry card | `14px` |
| Reference card | `14px` |
| Input / Select / Textarea (bordered) | `8px` |
| Status card | `24px` |
| CV File meta box | `16px` |
| CV Dropzone | `24px` |
| Button (pill) | `999px` |
| Theme toggle | `999px` |
| Status icon (circle) | `50%` |
| Entry card subtitle box | `8px` |

---

## Shadow Tokens

| Context | Value |
|---------|-------|
| Main card (light) | `0 18px 40px rgba(20, 24, 60, 0.18)` |
| Main card (dark) | `0 18px 40px rgba(6, 8, 20, 0.5)` |
| Entry card | `0 18px 30px rgba(15, 23, 42, 0.08)` |
| Button hover | `0 10px 18px rgba(15, 23, 42, 0.12)` |
| CV submit button | `0 16px 30px rgba(31, 59, 255, 0.2)` |
| Status card | `0 24px 50px rgba(15, 23, 42, 0.25)` |
| Input invalid ring | `0 0 0 2px rgba(229, 57, 53, 0.15)` |
| CV dropzone drag | `0 16px 30px rgba(53, 86, 255, 0.18)` |

---

## Component Style Notes

### Button

**Primary / Submit Button:**
```css
background: var(--accent);       /* #2612ff */
color: #ffffff;
border: none;
padding: 10px 18px;
border-radius: 999px;            /* pill shape */
font-weight: 600;
min-width: 140px;
cursor: pointer;
```

**Disabled State:**
```css
opacity: 0.55;
cursor: not-allowed;
filter: saturate(0.8);
```

**Submitting State:**
```css
opacity: 0.7;
cursor: wait;
```

**Hover (Entry Buttons):**
```css
transform: translateY(-1px);
box-shadow: 0 10px 18px rgba(15, 23, 42, 0.12);
transition: transform 0.2s ease, box-shadow 0.2s ease;
```

> Pattern: ปุ่มหลักทุกปุ่มเป็น pill shape (border-radius: 999px), ไม่มี border outline, ใช้ filled background เสมอ

---

### Input (Text / Underline Style)

```css
width: 100%;
border: none;
border-bottom: 2px solid var(--input);  /* underline only */
background: transparent;
padding: 8px 2px;
font-size: 15px;
color: var(--text);
outline: none;
transition: border-color 0.2s ease;
```

**Focus:**
```css
border-color: var(--accent);
```

**Invalid:**
```css
border-color: #e53935;
box-shadow: 0 0 0 2px rgba(229, 57, 53, 0.15);
```

**Placeholder:**
```css
color: color-mix(in srgb, var(--muted) 80%, transparent);
```

> **Pattern:** text inputs ใช้ underline-only style (ไม่มีกรอบล้อมรอบ) — ให้ความรู้สึก clean/minimal

---

### Select

```css
width: 100%;
border: 1px solid var(--input);   /* full border (ต่างจาก text input) */
border-radius: 8px;
padding: 8px 10px;
font-size: 15px;
color: var(--text);
background: transparent;          /* ใน light mode */
```

**Dark mode override:**
```css
background-color: var(--section-bg);
color: var(--text);
```

> **ข้อสังเกต:** Select ใช้ full border แทน underline-only ทำให้ visual style ของ Select และ Input ไม่สอดคล้องกัน — ถือเป็นความไม่สม่ำเสมอในระบบนี้

---

### Textarea

```css
width: 100%;
border: 1px solid var(--input);   /* full border เหมือน Select */
border-radius: 8px;
padding: 10px 12px;
font-size: 15px;
color: var(--text);
background: transparent;
resize: vertical;
```

---

### Card (Form Container)

```css
max-width: 920px;
margin: 0 auto;
background: var(--card);
border-radius: 18px;
overflow: hidden;
box-shadow: var(--shadow);
border: 1px solid var(--border);
position: relative;
```

> หน้าต่าง form หลักกว้างสูงสุด 920px และ centered เสมอ

---

### Question Block (Section Container)

```css
background: var(--section-bg);
border: 1px solid var(--border);
border-radius: 12px;
padding: 16px 18px 14px;
display: grid;
gap: 8px;
```

**Two-column variant:**
```css
grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
gap: 16px;
```

---

### Section Header

```css
font-weight: 700;
font-size: 15px;
color: var(--muted);
text-transform: uppercase;
letter-spacing: 1px;
```

> Section header ใช้สีมืด (muted) และ uppercase เพื่อแยกระดับ hierarchy จาก field label

---

### Label

```css
font-weight: 600;
font-size: 14px;
display: grid;
grid-template-columns: auto 1fr;
gap: 6px;
color: var(--text);
```

**Required Star:**
```css
color: #d93025;
margin-left: 4px;
```

---

### Error / Validation Message

```css
font-size: 12px;
color: #e53935;
/* มักแสดงเป็น text ใต้ field */
```

**Error box (ใช้เมื่อต้องการ highlight block):**
```css
background: rgba(198, 40, 40, 0.08);
border: 1px solid rgba(229, 57, 53, 0.5);
border-radius: 8px;
padding: 8px;
```

---

## Layout Structure

### Page Layout

```
.page (min-height: 100vh, padding: 28px 16px 56px)
  └─ .form-card (max-width: 920px, centered)
       ├─ .form-banner (height: 200px, gradient background)
       ├─ .accent-bar (height: 6px, solid accent color stripe)
       └─ .form-body (padding: 24px 28px 32px, display: grid, gap: 18px)
            ├─ HeaderSection (title + subtitle)
            ├─ <form> (display: grid, gap: 14px)
            │    ├─ BasicInfoSection
            │    ├─ EducationSection
            │    ├─ PositionSection
            │    └─ Conditional sections (Sales / Pharmacist / OnlineMarketing)
            └─ SubmitRow (submit button + status feedback)
```

### Form Width & Alignment
- Container: `max-width: 920px`, `margin: 0 auto` (center)
- Form body padding: `24px 28px 32px`
- ใช้ CSS Grid สำหรับ layout ทั้งหมด ไม่ใช้ Flexbox ยกเว้น submit row

### Single vs Multi-Column
- Default: **Single column** — question blocks เรียงแนวตั้ง
- Two-column: ใช้ `grid-template-columns: repeat(auto-fit, minmax(220px, 1fr))` ภายใน question block เดียว
- ไม่มี side-by-side sections ในระดับ page layout

### Section Division
- แต่ละ section ใส่ใน `<QuestionBlock>` ที่มี border, border-radius, และ padding ของตัวเอง
- Section header แสดงเหนือ block ด้วยสไตล์ uppercase muted text
- การแบ่ง section ชัดเจนผ่าน visual container ไม่ใช้ divider line

### Responsive Design

| Breakpoint | การเปลี่ยนแปลง |
|------------|--------------|
| ≤ 900px | Entry grid: เปลี่ยนเป็น single column |
| ≤ 640px | Form body padding ลดลง, form banner height ลด, submit row เปลี่ยนเป็น column direction |

**Mobile patterns (≤640px):**
```css
/* Form body */
padding: 20px 18px 26px;

/* Form banner */
height: 180px;

/* Submit row */
flex-direction: column;
align-items: flex-start;
```

### Reduced Motion Support
```css
@media (prefers-reduced-motion: reduce) {
  /* ปิด transition ทั้งหมด */
  body, .page, .form-card, .question-block,
  .gf-input, .gf-select, .gf-textarea,
  .theme-toggle, .submit-btn {
    transition: none;
  }
}
```

---

## Form UX Patterns

### Required Fields
- ใส่ `*` สีแดง (`#d93025`) หลัง label
- มี note ด้านบน form ว่า "* หมายถึงข้อมูลที่จำเป็น" (font-size: 12px, color: red)

### Field Grouping Logic
- จัดกลุ่มตาม **ประเภทข้อมูล**: ข้อมูลพื้นฐาน / ที่อยู่ / การศึกษา / ตำแหน่ง / ข้อมูลเฉพาะตำแหน่ง
- ใช้ `<QuestionBlock>` เป็น unit การจัดกลุ่ม
- Fields ที่เกี่ยวกันถูกจัดไว้ใน block เดียว (เช่น ชื่อ + นามสกุล ใน two-column grid เดียวกัน)

### Input Validation Behavior
- **Inline validation** — แสดง error ทันทีเมื่อ blur หรือ submit
- Error state: เปลี่ยน border เป็นสีแดง + แสดง error message ใต้ field
- ไม่มี real-time validation ระหว่างพิมพ์ (validate on blur/submit)
- Submit button เปลี่ยนเป็น disabled/saturated เมื่อมี invalid fields

### Step-by-Step Flow
- **ไม่มี multi-step wizard** — เป็น single-page form ยาวลงมา
- มี Entry Page แยกต่างหากให้เลือก "ยื่น CV" หรือ "กรอก form" — เป็น entry routing ไม่ใช่ step
- Conditional sections (Sales / Pharmacist) แสดง/ซ่อนตาม position ที่เลือก

### Submit Button Placement
- วางท้าย form ใน `.submit-row`
- Alignment: `flex-direction: row` บน desktop, `column` บน mobile
- ปุ่ม submit อยู่ชิดซ้าย (`align-items: flex-start` บน mobile, ค่า default บน desktop)
- ข้อความ back/cancel อยู่ในแนวเดียวกัน ถ้ามี

### Loading / Submitting State
- Submit button: `opacity: 0.7`, `cursor: wait`
- ปุ่ม submit disabled ระหว่างส่งข้อมูล

### Success / Error Feedback
- แสดง **Status Card** overlay หลัง submit (modal-like)
- Success: icon circle สีเขียว + checkmark SVG + animation stroke
- Error: icon circle สีแดง + X SVG
- Status Card: centered, `border-radius: 24px`, `box-shadow: 0 24px 50px ...`, animate `scale(0.95) → scale(1)`
- Overlay background: `rgba(15, 23, 42, 0.35)`

### Accessibility Considerations
- `aria-invalid` บน input ที่ error
- `aria-describedby` เชื่อม field กับ error message
- `@media (prefers-reduced-motion)` — ปิด animation ทั้งหมด
- Color contrast: text บน `--bg` ผ่าน WCAG AA (dark text บน light blue)
- Dark mode support ครบถ้วน ช่วย low-vision users ที่ใช้ dark mode

---

## Transitions & Animations

### Global Transition (applied to all themed elements)
```css
transition:
  background-color 0.35s ease,
  color 0.35s ease,
  border-color 0.35s ease,
  box-shadow 0.35s ease;
```

### Input Focus
```css
transition: border-color 0.2s ease;
```

### Button Hover
```css
transition: transform 0.2s ease, box-shadow 0.2s ease;
```

### Status Card Pop-in
```css
@keyframes status-pop {
  from { transform: scale(0.95); opacity: 0; }
  to   { transform: scale(1);    opacity: 1; }
}
animation: status-pop 0.25s ease;
```

### SVG Stroke Draw (Success/Error icon)
```css
@keyframes status-stroke {
  to { stroke-dashoffset: 0; }
}
/* Circle: 0.6s ease forwards */
/* Check/Cross: 0.4s 0.35s ease forwards */
```

---

## Inconsistencies ที่พบใน Design System

> ควรรับทราบก่อนนำ design language ไปใช้ใหม่ เพื่อตัดสินใจว่าจะ unify หรือรักษา pattern เดิม

1. **Input style ไม่สม่ำเสมอ:**
   - `<input type="text">` ใช้ **underline-only** (border-bottom เท่านั้น)
   - `<select>` และ `<textarea>` ใช้ **full border + border-radius: 8px**
   - ทำให้ visual weight ของ fields แตกต่างกันในหน้าเดียวกัน

2. **Color เฉพาะ page ไม่ผ่าน CSS Variable:**
   - สีของ entry cards (`#1c5ed0`, `#f28a21`) และ CV dropzone (`#3556ff`, `#9eb2ee`) เขียนเป็น hardcoded values
   - ถ้าต้องการ rebrand ต้องแก้ทีละไฟล์แทนที่จะแก้ variable เดียว

3. **Button border-radius inconsistency:**
   - Buttons ปกติ: `border-radius: 999px` (pill)
   - Entry page buttons: `border-radius: 6px` (rounded rectangle)
   - ทำให้ tone ภาพรวมต่างกันระหว่าง entry page กับ form page

4. **Shadow ไม่ใช้ token ครบ:**
   - `--shadow` variable ถูกนิยามแต่ shadow อื่น ๆ (entry card, status card, dropzone) ยังเป็น hardcoded ไม่ใช้ variable

5. **Gradient ของ banner และ entry page เขียนใน CSS โดยตรง:**
   - ไม่มี token สำหรับ gradient — ถ้า brand color เปลี่ยนต้องแก้ทุก gradient ด้วยมือ

---

## Design Tokens สรุปสำหรับ CRM Form ใหม่

### Color Tokens

```md
Primary (--accent):       #2612ff
Background (--bg):        #dfe6ff
Surface/Card (--card):    #ffffff
Section BG (--section-bg): #ffffff
Border (--border):        #e3e6f2
Input Border (--input):   #cfd5e5
Text Primary (--text):    #1b1f3b
Text Secondary (--muted): #6b6f85
Error:                    #e53935
Error Dark:               #d93025
Success:                  #27ae60
Shadow (--shadow):        0 18px 40px rgba(20, 24, 60, 0.18)
```

### Spacing Tokens

```md
Page padding (desktop):   28px 16px 56px
Page padding (mobile):    40px 16px 56px
Card padding:             24px 28px 32px
Card padding (mobile):    20px 18px 26px
Gap — form sections:      18px
Gap — question blocks:    14px
Gap — inside block:       8px
Gap — two-column:         16px
Gap — label / star:       6px
Input padding (underline): 8px 2px
Select/Textarea padding:   8px 10px / 10px 12px
```

### Component Style Notes

**Button:**
```
Shape:        Pill (border-radius: 999px)
Fill:         var(--accent) background, white text
Weight:       font-weight: 600
Padding:      10px 18px
Disabled:     opacity 0.55, cursor not-allowed, saturate(0.8)
Submitting:   opacity 0.7, cursor wait
Hover:        translateY(-1px) + shadow
```

**Input (Text):**
```
Style:         Underline only (border-bottom: 2px)
Idle color:    var(--input) = #cfd5e5
Focus color:   var(--accent) = #2612ff
Invalid color: #e53935 + ring shadow
Font size:     15px
```

**Select:**
```
Style:         Full border (1px solid var(--input))
Border-radius: 8px
Padding:       8px 10px
(ไม่ consistent กับ text input — ควร unify ใน CRM form)
```

**Textarea:**
```
Style:         Full border (1px solid var(--input))
Border-radius: 8px
Padding:       10px 12px
Resize:        vertical
```

**Card (Form Container):**
```
Max-width:     920px
Border:        1px solid var(--border)
Border-radius: 18px
Shadow:        var(--shadow)
Background:    var(--card)
Overflow:      hidden
```

**Section Header:**
```
Font size:       15px
Font weight:     700
Color:           var(--muted)
Text transform:  uppercase
Letter spacing:  1px
```

---

## โครงสร้าง Component ของ Form เดิม (อ้างอิงสำหรับ CRM)

```
App.jsx
├─ ApplyEntryPage.jsx       → หน้าเลือกวิธียื่นใบสมัคร (entry routing)
├─ CvUploadPage.jsx         → หน้าอัปโหลด CV (drag & drop)
└─ JobApplicationForm.jsx   → Form หลัก
     ├─ ThemeToggle.jsx         → ปุ่ม dark/light mode
     ├─ HeaderSection.jsx       → ชื่อ form + subtitle
     ├─ BasicInfoSection.jsx    → ชื่อ, เพศ, อายุ, โทรศัพท์, email
     ├─ EducationSection.jsx    → Line ID, การศึกษา, สถาบัน, สาขา
     ├─ PositionSection.jsx     → เลือกตำแหน่ง
     ├─ SalesSection.jsx        → (Conditional) ข้อมูลเฉพาะฝ่ายขาย
     ├─ PharmacistSection.jsx   → (Conditional) ข้อมูลเฉพาะเภสัชกร
     ├─ OnlineMarketingSection.jsx → (Conditional)
     ├─ ReferenceCard.jsx       → Card อ้างอิงข้อมูล (dynamic)
     └─ SubmitRow.jsx           → Submit button + status feedback
```

---

## คำแนะนำสำหรับ SC CRM Member Registration Form

1. **Reuse CSS Variable system ทั้งหมด** — copy `--accent`, `--bg`, `--card`, `--text`, `--muted`, `--border`, `--input`, `--shadow` แล้วปรับ `--accent` ให้ตรง brand สี SC
2. **Unify input style** — เลือกระหว่าง underline-only หรือ full border ให้สม่ำเสมอทั้ง form (แนะนำ full border สำหรับ CRM form เพราะชัดเจนกว่า สำหรับ user ทั่วไปที่ไม่ใช่ HR)
3. **คง font stack เดิม** — Roboto + Noto Sans Thai เหมาะกับ bilingual form ภาษาไทย-อังกฤษ
4. **ใช้ QuestionBlock pattern** — จัดกลุ่ม fields ด้วย card-in-card (border-radius: 12px) เพื่อให้ form ดู organized
5. **เพิ่ม token ให้ครบก่อน code** — เช่น gradient token, shadow token เพิ่มเติม เพื่อหลีกเลี่ยง hardcoded inconsistency แบบ form เดิม
6. **Dark mode ควร optional** — สำหรับ CRM registration form สาธารณะ อาจไม่จำเป็นต้องมี toggle แต่ควร `@media (prefers-color-scheme: dark)` ไว้
7. **Status Card pattern นำมาใช้ได้เลย** — pop-in animation + overlay pattern สำหรับ success/error feedback ดูดีและ accessible

---

*เอกสารนี้สร้างจากการวิเคราะห์ source code ของ ReactNJobApplicWeb โดยไม่มีการแก้ไข code ใด ๆ*
*ค่าที่ระบุว่า "(inferred)" หมายความว่าสกัดมาจากบริบทของ code ไม่ใช่จากการนิยาม token ตรง ๆ*
