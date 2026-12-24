// a bottom sheet sized to its content grows at most to this share of the screen height
export const SHEET_MAX_HEIGHT_RATIO = 0.8;

// height of the fade above a form sheet's action button, in design points
export const SHEET_FOOTER_FADE = 24;

// UIFormSheet's footer, where UISheetFooter shows a page's buttons.
// shortcut: one name for every form sheet, so two of them open at once would share it; give each its own
// (useId through a context) if form sheets ever stack
export const SHEET_FOOTER_HOST = "form-sheet-footer";

// how far a detached sheet floats from the screen's bottom, in points
export const SHEET_DETACHED_INSET = 16;
