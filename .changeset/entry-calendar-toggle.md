---
"@lunisolar-picker/react": minor
"@lunisolar-picker/theme": minor
---

Let users enter a lunar date as lunar from the start. When more than one calendar is enabled, `DatePicker` now shows solar and lunar buttons before the field and `WheelDatePicker` shows them above the drums, also in its sheet. Press "Lunar" and type `19900501` to get lunar 1 May 1990.

**Screens with lunar dates turned on get new buttons.** Set `showsCalendarToggle={false}` to keep them as they were. `WheelDatePicker` does not show the buttons when the app sets `entryCalendar`, and pickers with one calendar do not change. In a `DatePicker` with the buttons, switching inside the calendar also switches an empty field.

For your own layouts, use the new parts `DateField.CalendarToggle` and `Wheel.CalendarToggle`. Update the theme together with the react package so the buttons are styled.
