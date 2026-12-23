---
"@lunisolar-picker/react": patch
---

Switch a closed `WheelDatePicker` sheet between solar and lunar when the app changes `entryCalendar`. The same day is now reported in the new calendar and the sheet reopens on it, as the inline wheel already did. Previously the sheet kept opening in the old calendar, so a user could save a solar date while meaning a lunar one.
