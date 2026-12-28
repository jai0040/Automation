# CampusDean – Exam Timetable Test Cases Specification

## Overview
This specification covers end-to-end test cases for **Exam → Exam Timetable → Add Exam Timetable** (`/ExamTimeTable/Index` and `/ExamTimeTable/Create`), combining your recorded workflow rules with the live UI/validation behavior observed in CampusDean.

```mermaid
flowchart TD
    A["Exam → Exam Timetable Grid (TC_ET_001 - TC_ET_005)"] --> B["Add Exam Timetable Form & Header Fields (TC_ET_006 - TC_ET_015)"]
    B --> C["Exam Name Uniqueness per Standard (TC_ET_016 - TC_ET_020)"]
    B --> D["Standard, Division 'Select All' & Subject Load (TC_ET_021 - TC_ET_026)"]
    D --> E["Subject Details & Validation Rules (TC_ET_027 - TC_ET_042)"]
    E --> F["Right-Click Copy & Copy + Overwrite (TC_ET_043 - TC_ET_054)"]
    E & F --> G["Save, Edit, Delete, Print & Security (TC_ET_055 - TC_ET_066)"]
```

---

## 1. Field & Business Rules Matrix

### 1.1 Header & Configuration Fields
| Field | Control / Type | Mandatory? | Rules & Behavior |
| :--- | :--- | :---: | :--- |
| **Exam Name\*** | Text Input (`#ExamName`) | Yes | 3–200 characters. **Duplicate exam name is NOT allowed within the same Standard** (`"You Cannot enter Duplicate Exam Name in Same Standard"`, field clears). Same name in a *different* Standard is allowed. |
| **Exam Type\*** | Dropdown (`#ExamTypeID`) | Yes | Options e.g. `FA-1`, `Weekly Test`, `FA-2`, `SA-1`, `Internal`, `Unit Test-1`..`22`, `Annual Exam`. Needed alongside Standard to load subjects. |
| **Std / Course/Program\*** | Dropdown (`#SchoolStandardID`) | Yes | Selecting a Standard triggers: duplicate name check, Division list load, and Subject list load. |
| **Division\*** | Multi-Select (`#StandardDivisionIDs`) | Yes | Supports selecting individual divisions or **Select All** (`#T_StandardDivisionIDs`) to assign all divisions of the selected Standard. |
| **Result Grade\*** | Dropdown (`#ResultGradeID`) | Yes | e.g., `SCHOLASTIC A`, `SCHOLASTIC B`, `CO SCHOLASTIC ACTIVITIES`. Includes `+` quick-create action. |
| **Round-Off Marks\*** | Dropdown (`#RoundOff`) | Yes | Options: `0`, `1`, `2`. |
| **Rank Profile** | Dropdown (`#RankProfileId`) | No | Optional exam/rank profile selection. |
| **Remarks** | Text Input (`#Remarks`) | No | Optional; if entered, 3–300 characters. |
| **Mobile App Flags** | Checkboxes | No | `Show Exam Timetable In Mobile App`, `Show Result In Mobile App`, `Display Combined Marks in Mobile App` (selected **only when a subject appears two or more times**, e.g. Written + Oral). |
| **SMS Send Type** | Dropdown | No | `None`, `Only SMS`, `Only Notification`, `All`. |

### 1.2 Subject Table Fields & Right-Click Copy Matrix
Once Standard (and Exam Type) is selected, all subjects assigned to that Standard load into `#divSubjectDetailList`:

| Column / Field | Type | Mandatory? | Right-Click Copy / Copy+Overwrite? | Rules & Validation |
| :--- | :--- | :---: | :---: | :--- |
| **Subject** | Dropdown (`SubjectID`) | Yes | No | Auto-populated with subjects assigned to selected Standard. |
| **Total Marks** | Numeric (`TotalMarks`) | Yes | **Yes (`copy` / `copy + overwrite`, `down` / `up`)** | Numeric only, `min = 1`, max 7 chars. |
| **Passing Marks** | Numeric (`PassingMarks`) | Yes | **Yes (`copy` / `copy + overwrite`, `down` / `up`)** | Numeric only, `min = 1`, max 7 chars; must not exceed Total Marks. |
| **Subject Exam Type** | Dropdown (`SubjectExamTypeID`) | Yes | **Yes (`copy` / `copy + overwrite`, `down` / `up`)** | `Written`, `Oral`. |
| **Exam Date & Time** | DateTime Picker (`strExamDateTime`) | Yes | No | Format `DD-MMM-YYYY hh:mm A`; bounded within active academic session dates. |
| **Duration (Minutes)** | Numeric (`DurationTime`) | Yes | **Yes (`copy` / `copy + overwrite`, `down` / `up`)** | Numeric only, max 7 chars. |
| **Subject-wise Result Display** | Dropdown (`SubjectResultDisplayTypeID`) | Yes | **Yes (`copy` / `copy + overwrite`, `down` / `up`)** | Options: `-`, `/`, `/ 2`, `Grade`, `Marks`. |
| **Include in Total Marks** | Checkbox (`IsIncludeInTotal`) | Conditional | Header `selectAll` checkbox | User can click per-subject checkbox or header **selectAll**. **At least one subject** must have `IsIncludeInTotal` checked before saving. |
| **Syllabus Details** | Text Input (`SyllabusDetails`) | No (Optional) | No | Optional; if entered, **1 or 2 characters are rejected (minimum 3 characters required)**, max 300 characters. |

> [!NOTE]
> **Right-Click Context Menu Behavior (`copy` vs `copy + overwrite`):**
> - **`copy → down / up`**: Copies the source cell's value **only into empty cells** below or above in the same column; existing non-empty values are preserved.
> - **`copy + overwrite → down / up`**: Copies the source cell's value into **all cells** below or above in the same column, overwriting any existing values.

---

## 2. Detailed Test Cases

### 2.1 Navigation & Grid Screen
| ID | Title | Preconditions | Steps | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC_ET_001** | Navigate to Exam Timetable Grid | Logged in as Admin | 1. Click **Exam** in left sidebar.<br>2. Click **Exam Timetable**. | Exam Timetable grid loads with columns: `EXAM TIMETABLE NAME`, `EXAM TYPE`, `STANDARD`, `DIVISION`, `RESULT GRADE`, `SHOW EXAM TIMETABLE IN MOBILE APP`, `SHOW RESULT IN MOBILE APP`, `ACTIONS`, and toolbar buttons `Add Exam Timetable`, `Print`, `Print Setting`. | P1 (`@smoke`) |
| **TC_ET_002** | Open Add Exam Timetable Form | On Exam Timetable grid | 1. Click **Add Exam Timetable**. | Add Exam Timetable creation form opens with Exam Name, Exam Type, Standard, Division, Result Grade, Round-Off Marks, and Save/Print/Cancel buttons. | P1 (`@smoke`) |
| **TC_ET_003** | Grid Search / Filter by School & Session | On Exam Timetable grid | 1. Change School / Academic Session in top header and click Search. | Grid refreshes to show timetables matching the selected School and Session. | P2 |
| **TC_ET_004** | Print Setting Modal Opens from Grid | On Exam Timetable grid | 1. Click **Print Setting**. | Print Setting modal opens showing Page Size (`A4`/`A5`/`A3`), Orientation, Margins, and Save button. | P3 |
| **TC_ET_005** | Cancel Creation Returns to Grid | On Add Exam Timetable form | 1. Enter partial Exam Name.<br>2. Click **Cancel**. | Navigates back to Exam Timetable grid; no timetable record is created. | P1 |

---

### 2.2 Header Fields & Mandatory Validations
| ID | Title | Preconditions | Steps | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC_ET_006** | Save with All Header Fields Blank | On Add Exam Timetable form | 1. Leave all fields empty.<br>2. Click **Save**. | Save is blocked; validation messages appear (`Enter Exam Name`, `Select Exam Type`, `Class`, `Division is required`, `Select Result Grade`, `Select Round Off`). | P1 |
| **TC_ET_007** | Exam Name Minimum Length (< 3 chars) | On Add Exam Timetable form | 1. Enter `AB` in **Exam Name**.<br>2. Tab out / click **Save**. | Validation error: `"The Exam Name must be between The 3 and 200 characters long"`. | P2 |
| **TC_ET_008** | Exam Name Maximum Length (> 200 chars) | On Add Exam Timetable form | 1. Attempt to type/paste 205 characters into **Exam Name**. | Input enforces `maxlength="200"` or blocks submission with length validation error. | P2 |
| **TC_ET_009** | Missing Exam Type Blocks Save | On Add Exam Timetable form | 1. Fill Exam Name, Standard, Division, Result Grade, Round-Off Marks.<br>2. Leave Exam Type unselected.<br>3. Click **Save**. | Save is blocked with `"Select Exam Type"`. | P1 |
| **TC_ET_010** | Missing Standard Blocks Save | On Add Exam Timetable form | 1. Fill Exam Name and Exam Type.<br>2. Leave Standard unselected.<br>3. Click **Save**. | Save is blocked; Divisions and Subjects do not load. | P1 |
| **TC_ET_011** | Missing Division Blocks Save | On Add Exam Timetable form | 1. Fill Exam Name, Exam Type, Standard, Result Grade, Round-Off Marks.<br>2. Leave Division empty.<br>3. Click **Save**. | Save is blocked with `"Division is required"`. | P1 |
| **TC_ET_012** | Missing Result Grade Blocks Save | On Add Exam Timetable form | 1. Fill all required fields except Result Grade.<br>2. Click **Save**. | Save is blocked with `"Select Result Grade"`. | P1 |
| **TC_ET_013** | Missing Round-Off Marks Blocks Save | On Add Exam Timetable form | 1. Fill all required fields except Round-Off Marks.<br>2. Click **Save**. | Save is blocked with `"Select Round Off"`. | P1 |
| **TC_ET_014** | Round-Off Marks Options Verification | On Add Exam Timetable form | 1. Open **Round-Off Marks** dropdown. | Displays valid options `0`, `1`, and `2`, and accepts selection of each. | P2 |
| **TC_ET_015** | Optional Remarks Length Validation | On Add Exam Timetable form | 1. Enter `OK` (2 chars) in **Remarks** and trigger validation. | Validation message appears (`"The Remarks must be between The 3 and 300 characters long"`); leaving Remarks blank allows Save. | P3 |

---

### 2.3 Duplicate Exam Name Rule (Per Standard)
| ID | Title | Preconditions | Steps | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC_ET_016** | Duplicate Exam Name in Same Standard Is Rejected (Enter Name First) | Existing timetable `Mid Term 2026` in `Sem - 1` | 1. Enter `Mid Term 2026` in **Exam Name**.<br>2. Select Standard `Sem - 1`. | Alert appears: `"You Cannot enter Duplicate Exam Name in Same Standard"`, and **Exam Name** is cleared automatically. | P1 |
| **TC_ET_017** | Duplicate Exam Name in Same Standard Is Rejected (Select Standard First) | Existing timetable `Mid Term 2026` in `Sem - 1` | 1. Select Standard `Sem - 1`.<br>2. Enter `Mid Term 2026` in **Exam Name** and blur/tab out. | Alert appears: `"You Cannot enter Duplicate Exam Name in Same Standard"`, and **Exam Name** is cleared. | P1 |
| **TC_ET_018** | Case-Insensitive / Whitespace Duplicate Exam Name Check | Existing timetable `Mid Term 2026` in `Sem - 1` | 1. Select Standard `Sem - 1`.<br>2. Enter `mid term 2026` or ` Mid Term 2026 `. | System rejects duplicate (if trimmed/case-insensitive on backend) or verifies exact duplicate handling without creating two identical records. | P2 |
| **TC_ET_019** | Same Exam Name Allowed in Different Standard | Existing timetable `Mid Term 2026` in `Sem - 1` | 1. Enter `Mid Term 2026` in **Exam Name**.<br>2. Select a different Standard (e.g., `Sem - 3`).<br>3. Complete required fields and Save. | No duplicate error is shown; timetable saves successfully for `Sem - 3`. | P1 |
| **TC_ET_020** | Editing Existing Timetable Keeps Its Own Exam Name | Existing timetable `Mid Term 2026` in `Sem - 1` | 1. Open `Mid Term 2026` in Edit mode.<br>2. Modify Remarks/marks without changing Exam Name.<br>3. Save. | System does NOT treat the record's own name as a duplicate; update succeeds. | P1 |

---

### 2.4 Standard, Division ("Select All") & Subject Auto-Loading
| ID | Title | Preconditions | Steps | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC_ET_021** | Divisions Load Dynamically When Standard Is Selected | On Add Exam Timetable form | 1. Select Standard `Sem - 1`.<br>2. Inspect Division selector. | Division multi-select populates only divisions mapped to `Sem - 1` (e.g., `A`, `B`, `C`, `D`). | P1 |
| **TC_ET_022** | "Select All" Selects Every Division for Selected Standard | Standard `Sem - 1` selected | 1. Click **Select All** in the Division multi-select. | All divisions (`A`, `B`, `C`, `D`) become selected; unchecking **Select All** deselects them. | P1 |
| **TC_ET_023** | Selecting Partial Subset of Divisions | Standard `Sem - 1` selected | 1. Select only Division `A` and `B` (leave `C`, `D` unselected).<br>2. Complete form and Save. | Timetable saves and displays only `A, B` under Division on the grid. | P2 |
| **TC_ET_024** | Assigned Subjects Auto-Load After Selecting Standard & Exam Type | Subjects mapped to `Sem - 1` | 1. Select **Exam Type**.<br>2. Select **Standard** `Sem - 1`. | Subject Details grid populates all subjects assigned to `Sem - 1` automatically. | P1 (`@smoke`) |
| **TC_ET_025** | Changing Standard Replaces Subject List & Clears Previous Rows | Standard `Sem - 1` loaded with subjects | 1. Change Standard from `Sem - 1` to `Sem - 3`. | Division options reset to `Sem - 3` divisions, and Subject Details grid reloads with `Sem - 3` subjects. | P1 |
| **TC_ET_026** | Standard with No Assigned Subjects Shows Empty / Single Blank Row | Standard with 0 subjects (or remove all rows) | 1. Remove all subject rows until `< 3` table rows remain.<br>2. Click **Save**. | Alert shows: `"Please add atleast one subject detail."` and Save is blocked. | P2 |

---

### 2.5 Subject Details Table & Validations
| ID | Title | Preconditions | Steps | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC_ET_027** | Enter Complete Subject Row Details | Subjects loaded for Standard | 1. For a subject row, enter:<br>- Total Marks: `100`<br>- Passing Marks: `35`<br>- Subject Exam Type: `Written`<br>- Exam Date & Time: valid session date/time<br>- Duration: `180`<br>- Subject-wise Result Display: `Marks`<br>- Check `Include in Total Marks`. | All values are accepted without client-side errors. | P1 |
| **TC_ET_028** | Blank Total Marks Blocks Save | Subjects loaded | 1. Leave **Total Marks** empty on a subject row.<br>2. Fill all other fields and click **Save**. | Save is blocked with `"Total Marks is required"`. | P1 |
| **TC_ET_029** | Total Marks Rejects Non-Numeric & Zero/Negative Values | Subjects loaded | 1. Try entering `abc`, `0`, or `-10` in **Total Marks**. | Non-numeric characters are blocked by `OnlyNumeric`; `0` / `< 1` violates `min="1"` validation. | P2 |
| **TC_ET_030** | Blank Passing Marks Blocks Save | Subjects loaded | 1. Leave **Passing Marks** empty.<br>2. Click **Save**. | Save is blocked with `"Passing Marks is required"`. | P1 |
| **TC_ET_031** | Passing Marks Greater Than Total Marks Is Rejected | Subjects loaded | 1. Enter Total Marks = `50`, Passing Marks = `60`.<br>2. Fill remaining fields and click **Save**. | Save is blocked with marks validation alert (`"Total Marks must be less than or equal to..."` / invalid passing marks). | P1 |
| **TC_ET_032** | Passing Marks Equal to Total Marks Boundary | Subjects loaded | 1. Enter Total Marks = `100`, Passing Marks = `100`.<br>2. Fill remaining fields and Save. | Allowed (boundary valid) or validates consistently per business rule. | P2 |
| **TC_ET_033** | Missing Subject Exam Type Blocks Save | Subjects loaded | 1. Leave **Subject Exam Type** unselected (`Written`/`Oral`).<br>2. Click **Save**. | Save is blocked with `"Subject Exam Type is required"`. | P1 |
| **TC_ET_034** | Subject Exam Type Options (`Written`, `Oral`) | Subjects loaded | 1. Select `Written` for Subject 1 and `Oral` for Subject 2. | Both options are selectable and persist after Save. | P2 |
| **TC_ET_035** | Blank Duration Blocks Save | Subjects loaded | 1. Leave **Duration (Minutes)** empty.<br>2. Click **Save**. | Save is blocked with `"Duration (Minutes) is required"`. | P1 |
| **TC_ET_036** | Non-Numeric Duration Is Rejected | Subjects loaded | 1. Type `abc` into **Duration (Minutes)**. | Non-numeric characters are blocked (`OnlyNumeric`) or flagged with `"The field Duration Time must be a number."`. | P2 |
| **TC_ET_037** | Missing Subject-wise Result Display Blocks Save | Subjects loaded | 1. Leave **Subject-wise Result Display** unselected.<br>2. Click **Save**. | Save is blocked with `"Subject-wise Result Display is required"`. | P1 |
| **TC_ET_038** | Subject-wise Result Display Options Verification | Subjects loaded | 1. Open **Subject-wise Result Display** dropdown. | Options `-`, `/`, `/ 2`, `Grade`, `Marks` are available and selectable. | P2 |
| **TC_ET_039** | Exam Date & Time Respects Academic Session Bounds | Subjects loaded | 1. Open **Exam Date & Time** picker.<br>2. Check dates outside active session (`< 01-Apr-2026` or `> 31-Mar-2027`). | Out-of-session dates are disabled; valid `DD-MMM-YYYY hh:mm A` date/time is accepted. | P2 |
| **TC_ET_040** | At Least One "Include in Total Marks" Required | Subjects loaded | 1. Fill all subject fields.<br>2. Uncheck **Include in Total Marks** on ALL rows.<br>3. Click **Save**. | Save is blocked and alert shows: `Select atleast one "Is Include In Total."`. | P1 |
| **TC_ET_041** | Select All Header Checkbox for "Include in Total Marks" | Multiple subjects loaded | 1. Click the header **selectAll** checkbox for `Include in Total Marks`.<br>2. Uncheck it. | Checks all subject rows' `Include in Total Marks` checkboxes together, and unchecks all when toggled off. | P2 |
| **TC_ET_042** | Syllabus Details Minimum Length (1 or 2 Chars Rejected; >= 3 Allowed) | Subjects loaded | 1. Leave Syllabus Details blank (optional) OR enter `A` (1 char) / `AB` (2 chars) in **Syllabus Details** and trigger Save.<br>2. Update to `Unit 1` (>= 3 chars). | Blank is allowed; entering 1 or 2 characters is blocked by minimum length validation (`>= 3` chars required); 3+ characters is accepted. | P1 |
| **TC_ET_042a** | Syllabus Details Max Length (300 chars) | Subjects loaded | 1. Enter 305 characters into **Syllabus Details**. | Input truncates at 300 characters (`maxlength="300"`). | P3 |

---

### 2.6 Right-Click `copy` & `copy + overwrite` (Up / Down)
| ID | Title | Preconditions | Steps | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC_ET_043** | Right-Click Context Menu Shows `copy` & `copy + overwrite` | >= 3 subject rows loaded | 1. Right-click on Row 1 **Total Marks** cell (`td.indicator`). | Context menu opens showing **`copy`** (`down` / `up`) and **`copy + overwrite`** (`down` / `up`). | P1 |
| **TC_ET_044** | Total Marks: `copy → down` Fills Only Empty Cells Below | Row 1 Total Marks = `100`, Row 2 = empty, Row 3 = `50` | 1. Right-click Row 1 Total Marks.<br>2. Select **`copy` → `down`**. | Row 2 becomes `100`; Row 3 stays `50` (not overwritten); Row 1 stays `100`. | P1 |
| **TC_ET_045** | Total Marks: `copy + overwrite → down` Overwrites All Below | Row 1 Total Marks = `100`, Row 2 = empty, Row 3 = `50` | 1. Right-click Row 1 Total Marks.<br>2. Select **`copy + overwrite` → `down`**. | Both Row 2 and Row 3 Total Marks are updated to `100`. | P1 (`@smoke`) |
| **TC_ET_046** | Total Marks: `copy → up` and `copy + overwrite → up` | Row 1 = `50`, Row 2 = empty, Row 3 = `80` | 1. Right-click Row 3 Total Marks → **`copy` → `up`**.<br>2. Verify Row 2 = `80`, Row 1 stays `50`.<br>3. Right-click Row 3 → **`copy + overwrite` → `up`**. | On overwrite, both Row 1 and Row 2 become `80`. | P2 |
| **TC_ET_047** | Passing Marks: `copy + overwrite → down` | >= 3 subject rows with mixed Passing Marks | 1. Enter `35` in Row 1 **Passing Marks**.<br>2. Right-click Row 1 Passing Marks → **`copy + overwrite` → `down`**. | All subsequent rows' Passing Marks update to `35`. | P1 |
| **TC_ET_048** | Passing Marks: `copy → down` Preserves Existing Values | Row 1 = `35`, Row 2 = empty, Row 3 = `40` | 1. Right-click Row 1 Passing Marks → **`copy` → `down`**. | Row 2 becomes `35`; Row 3 retains `40`. | P2 |
| **TC_ET_049** | Subject Exam Type: `copy + overwrite → down` | >= 3 subject rows; Row 2 = `Oral` | 1. Select `Written` in Row 1 **Subject Exam Type**.<br>2. Right-click Row 1 cell → **`copy + overwrite` → `down`**. | All rows below update Subject Exam Type to `Written`. | P1 |
| **TC_ET_050** | Subject Exam Type: `copy → up` Preserves Non-Empty Rows Above | Row 1 = `Oral`, Row 2 = empty, Row 3 = `Written` | 1. Right-click Row 3 Subject Exam Type → **`copy` → `up`**. | Row 2 becomes `Written`; Row 1 retains `Oral`. | P2 |
| **TC_ET_051** | Duration (Minutes): `copy + overwrite → down` | >= 3 subject rows; Row 2 Duration = `90` | 1. Enter `180` in Row 1 **Duration**.<br>2. Right-click Row 1 Duration → **`copy + overwrite` → `down`**. | All rows below update Duration to `180`. | P1 |
| **TC_ET_052** | Duration (Minutes): `copy → down` Preserves Non-Empty Rows Below | Row 1 = `180`, Row 2 = empty, Row 3 = `120` | 1. Right-click Row 1 Duration → **`copy` → `down`**. | Row 2 becomes `180`; Row 3 retains `120`. | P2 |
| **TC_ET_053** | Subject-wise Result Display: `copy + overwrite → down` | >= 3 subject rows; Row 2 = `Grade` | 1. Select `Marks` in Row 1 **Subject-wise Result Display**.<br>2. Right-click Row 1 cell → **`copy + overwrite` → `down`**. | All rows below update Subject-wise Result Display to `Marks`. | P1 |
| **TC_ET_054** | Subject-wise Result Display: `copy → up` Preserves Non-Empty Rows Above | Row 1 = `Grade`, Row 2 = empty, Row 3 = `Marks` | 1. Right-click Row 3 cell → **`copy` → `up`**. | Row 2 becomes `Marks`; Row 1 retains `Grade`. | P2 |

---

### 2.7 End-to-End Save, Edit, Delete, Print & Security
| ID | Title | Preconditions | Steps | Expected Result | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC_ET_055** | Full End-to-End Create Exam Timetable Using `copy + overwrite`, `Include in Total Marks` & `Syllabus Details` | Admin logged in; Standard has >= 2 subjects | 1. Open Exam → Exam Timetable → **Add Exam Timetable**.<br>2. Enter unique **Exam Name**, select **Exam Type**, **Standard**, **Select All** Divisions, **Result Grade**, **Round-Off Marks**.<br>3. Enter Row 1 values (Total Marks, Passing Marks, Subject Exam Type, Duration, Result Display) and use **`copy + overwrite → down`** on each.<br>4. Click **Include in Total Marks** (row or header `selectAll`) and optionally enter **Syllabus Details** (>= 3 chars).<br>5. Click **Save**. | Redirects to grid, and new Exam Timetable row appears with matching Name, Exam Type, Standard, Divisions, and Result Grade; Edit view retains `Include in Total Marks` and `Syllabus Details`. | P1 (`@smoke`) |
| **TC_ET_056** | Created Data Persists Completely in Edit Mode | Timetable created in TC_ET_055 | 1. Locate created timetable on grid and click **Edit**.<br>2. Inspect header fields, divisions, and all subject rows. | All saved values (Exam Name, Type, Standard, Divisions, Grade, Round-Off, and every subject's marks/duration/type/display/include flag) match what was saved. | P1 |
| **TC_ET_057** | Double-Clicking Save Does Not Create Duplicate Timetables | Valid filled Add Exam Timetable form | 1. Double-click **Save** quickly. | Exactly one timetable record is created on the grid. | P2 |
| **TC_ET_058** | Add (`+`) & Remove (`×`) Subject Row | On Add Exam Timetable form | 1. Click red **`+` (Add New Row)** button to append a row and select a subject.<br>2. Click **`×`** on the added row to remove it. | Row is added cleanly (allowing a subject to be selected/added multiple times) and removed cleanly via `×` without affecting remaining rows. | P2 |
| **TC_ET_059** | Cannot Remove Subject Row with Existing Marks Entry | Timetable in Edit mode with marks entered for Subject 1 | 1. Click Remove on Subject 1. | Blocked with SweetAlert: `"This subject marks entry already entered, so you can't remove this subject..."`. | P2 |
| **TC_ET_060** | Edit Blocked When Exam Already Used in CCE Configuration | Timetable linked in CCE configuration | 1. Click **Edit** on CCE-linked timetable. | Alert displays: `"You can't edit this exam time table ,because this exam already used in CCE configuration."` and form is locked. | P2 |
| **TC_ET_061** | Delete Timetable Without Marks Entry | Timetable with 0 marks entries | 1. Click **Delete** in grid Actions column. | Record is deleted immediately without marks warning and disappears from grid. | P1 |
| **TC_ET_062** | Delete Timetable With Existing Marks Entry Shows Warning | Timetable with marks entered | 1. Click **Delete** in grid Actions column.<br>2. Verify warning dialog; test Cancel then Confirm. | Warning appears: `"You have done marks entry for this exam. If you will delete this exam then marks entry will also get deleted..."`. Canceling keeps record; confirming deletes it. | P2 |
| **TC_ET_063** | Print Exam Timetable Opens Print View | Saved Exam Timetable | 1. Click **Print** on grid row or Edit screen. | Opens `/ExamTimeTable/PrintExamTimeTable?ExamTimeTableId=...` in a new tab/window. | P3 |
| **TC_ET_064** | Mobile App Visibility Flags (Show Exam Timetable, Show Result, Display Combined Marks) Persist | Creating timetable with a subject appearing >= 2 times | 1. Add a duplicate subject row via **`+`** (e.g. `Written` + `Oral`).<br>2. Check **Show Exam Timetable In Mobile App**, **Show Result In Mobile App**, and **Display Combined Marks in Mobile App**.<br>3. Save and re-open in Edit mode. | All 3 Mobile App checkboxes remain checked in Edit mode and reflect accurately on the grid. | P2 |
| **TC_ET_065** | XSS Payload in Exam Name / Remarks Is Sanitized | On Add Exam Timetable form | 1. Enter `<script>window.__xss=1</script>` in **Exam Name** or **Remarks**.<br>2. Save/reload grid. | Script does not execute; text is escaped or rejected safely. | P2 |
| **TC_ET_066** | View-Only Role Cannot Add/Edit/Delete Exam Timetable | Logged in as view-only user | 1. Navigate to Exam → Exam Timetable. | **Add Exam Timetable**, Edit, and Delete actions are hidden or unauthorized. | P2 |
