# Project Specification: Thai Home Vegetable Growing Dashboard (ปลูกผักกินเอง)

## 1. Project Overview
A lightweight, client-side web application / dashboard designed to help beginners in Thailand grow popular Thai vegetables at home.
- **No Login Required:** Users can browse, select a vegetable, start growing, and track daily checklists immediately.
- **Persistence:** All active crops, start dates, selected province, and checklist statuses are saved automatically in `localStorage`.

## 2. Tech Stack & Constraints
- **Frontend:** Single Page Application using HTML5, Tailwind CSS (via CDN or standard setup), and Vanilla JavaScript (or React + Vite if initialized in workspace).
- **Icons:** Lucide Icons or FontAwesome (via CDN).
- **Data Storage:** Browser `localStorage` (include JSON Export/Import backup feature).
- **Language:** Thai (UI text, vegetable names, instructions, calendar labels).
- **Design Aesthetic:** Clean, modern, nature-inspired (soft greens, warm off-white background, rounded cards, clear typography like `Prompt` or `Sarabun` from Google Fonts). Fully responsive for desktop and mobile.

## 3. Core User Flow & Views

### View 1: Explore & Filter (หน้าแรก - สำรวจผัก)
- **Header:** App title, current month display, and a prominent **Province Selector Dropdown** (include representative provinces across all 4 regions: เหนือ, อีสาน, กลาง, ใต้ — e.g., เชียงใหม่, สกลนคร, ขอนแก่น, กรุงเทพฯ, ชลบุรี, ภูเก็ต, สงขลา).
- **Quick Filter Tabs:** Filter by *ทั้งหมด (All)*, *เหมาะกับจังหวัดที่เลือก (Recommended for Province)*, *โตไว (< 30 วัน)*, *พื้นที่น้อย/ระเบียง (Balcony/Pot)*.
- **Vegetable Cards Grid:** Display a visual card for each vegetable with:
  - High-quality image (use clean SVG/emoji illustration or reliable placeholder image URLs).
  - Name (e.g., ผักบุ้งจีน, กวางตุ้ง, กะเพรา, ผักชี, ต้นหอม, พริกขี้หนูสวน).
  - Key badges: Difficulty (`ง่าย`/`ปานกลาง`), Harvest days (`25 วัน`), Sunlight level.
  - Region/Province compatibility badge (e.g., "เหมาะกับจังหวัดคุณ").
  - Clicking a card opens the **Crop Detail Modal/View**.

### View 2: Crop Detail Modal (หน้ารายละเอียดผัก)
- Show full growing guide: Harvest time, best season/months, watering frequency, soil/pot advice.
- **Pre-planting Checklist:** List of required items (เมล็ดพันธุ์, ดินปลูก, กระถาง, ปุ๋ยคอก).
- **Schedule Preview:** Compact timeline preview of key milestones (e.g., Day 1, Day 7, Day 14, Harvest).
- **Primary Action:**
  - Date picker defaulting to today (`เริ่มปลูกวันที่`).
  - Button: **`+ เริ่มต้นปลูกต้นนี้`** -> Adds the crop instance to `localStorage`, generates dated tasks, and switches to the **My Planting Calendar** view.

### View 3: My Planting Dashboard & Calendar (ปฏิทินและเช็กลิสต์การปลูก)
- **Today's Tasks Panel:** Summary of all tasks due **today** across all active crops, with interactive checkboxes.
- **Interactive Monthly Calendar:**
  - Grid view of the month (Sun–Sat, Thai month names).
  - Color-coded dots/tags inside each date cell representing scheduled tasks for active crops.
  - Clicking any date displays a side/bottom panel showing all tasks for that specific day with checkboxes.
- **Active Crops Progress List:**
  - Card/row for each crop currently being grown showing: Start Date, Days Elapsed (`วันที่ X จาก Y`), Progress Bar (`%`), and a button to remove/finish the crop.
- **Data Backup Controls:** Small buttons for `Export JSON` and `Import JSON` to move data between devices.

## 4. Data Structure (JSON Schema)
Store vegetable definitions in a clean, easily extensible file (`data/vegetables.js` or `data/vegetables.json`):

```json
{
  "id": "morning-glory",
  "name": "ผักบุ้งจีน",
  "scientificOrAlt": "Chinese Morning Glory",
  "harvestDays": 25,
  "difficulty": "ง่าย",
  "sunlight": "แดดจัด 6-8 ชม.",
  "potSize": "กระถางหรือกระบะลึก 15 ซม. ขึ้นไป",
  "suitableRegions": ["เหนือ", "อีสาน", "กลาง", "ใต้"],
  "suitableMonths": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  "preparations": ["เมล็ดพันธุ์ผักบุ้งจีน", "ดินร่วนผสมปุ๋ยคอก", "กระถางหรือกระบะปลูก"],
  "schedule": [
    { "dayOffset": 0, "title": "แช่เมล็ดและหยอดเมล็ด", "task": "แช่เมล็ดในน้ำอุ่น 6-12 ชม. แล้วหยอดลงดิน กลบดินบาง ๆ รดน้ำชุ่ม" },
    { "dayOffset": 4, "title": "ตรวจสอบการงอก", "task": "ต้นอ่อนเริ่มงอก นำออกรับแดดอ่อน ๆ ช่วงเช้า รดน้ำวันละ 2 ครั้ง" },
    { "dayOffset": 7, "title": "ถอนแยกต้นอ่อน", "task": "ถอนต้นที่ไม่แข็งแรงออก เว้นระยะห่างประมาณ 3-5 ซม. ให้โปร่ง" },
    { "dayOffset": 14, "title": "ใส่ปุ๋ยบำรุงใบ", "task": "ใส่ปุ๋ยคอกหรือปุ๋ยหมักรอบโคนต้น รดน้ำตามทันที" },
    { "dayOffset": 20, "title": "ตรวจเช็กความสมบูรณ์", "task": "เฝ้าระวังหนอนและเพลี้ย รดน้ำสม่ำเสมอ" },
    { "dayOffset": 25, "title": "เก็บเกี่ยว", "task": "ตัดโคนต้นสูงจากพื้นดิน 2 นิ้ว เพื่อให้แตกยอดใหม่ได้ หรือถอนทั้งราก" }
  ]
}
