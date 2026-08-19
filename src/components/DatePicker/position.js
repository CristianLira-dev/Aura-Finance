const DEFAULT_MARGIN = 12;
const DEFAULT_GAP = 8;
const DEFAULT_MIN_WIDTH = 286;
const DEFAULT_MAX_WIDTH = 336;
const DEFAULT_HEIGHT = 360;

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function calculateDatePickerPosition(
  anchorRect,
  calendarRect = {},
  viewport = {},
  options = {},
) {
  const margin = options.margin ?? DEFAULT_MARGIN;
  const gap = options.gap ?? DEFAULT_GAP;
  const minWidth = options.minWidth ?? DEFAULT_MIN_WIDTH;
  const maxWidth = options.maxWidth ?? DEFAULT_MAX_WIDTH;
  const viewportWidth = Math.max(Number(viewport.width) || 0, 0);
  const viewportHeight = Math.max(Number(viewport.height) || 0, 0);
  const availableWidth = Math.max(viewportWidth - margin * 2, 0);
  const availableHeight = Math.max(viewportHeight - margin * 2, 0);
  const width = Math.min(
    Math.max(Number(anchorRect?.width) || 0, minWidth),
    maxWidth,
    availableWidth || maxWidth,
  );
  const calendarHeight = Math.min(
    Math.max(Number(calendarRect?.height) || DEFAULT_HEIGHT, 0),
    availableHeight || DEFAULT_HEIGHT,
  );
  const anchorTop = Number(anchorRect?.top) || 0;
  const anchorBottom = Number(anchorRect?.bottom) || anchorTop;
  const anchorLeft = Number(anchorRect?.left) || 0;
  const belowTop = anchorBottom + gap;
  const aboveTop = anchorTop - gap - calendarHeight;
  const hasRoomBelow = belowTop + calendarHeight <= viewportHeight - margin;
  const hasRoomAbove = aboveTop >= margin;
  const placement = hasRoomBelow || !hasRoomAbove ? "below" : "above";
  const maxTop = Math.max(margin, viewportHeight - calendarHeight - margin);
  const top = clamp(placement === "below" ? belowTop : aboveTop, margin, maxTop);
  const maxLeft = Math.max(margin, viewportWidth - width - margin);
  const left = clamp(anchorLeft, margin, maxLeft);

  return {
    top,
    left,
    width,
    maxHeight: availableHeight,
    placement,
  };
}
