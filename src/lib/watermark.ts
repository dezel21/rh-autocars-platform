export type WatermarkPosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left";

export type ExportImageFormat = "image/jpeg" | "image/png" | "image/webp";

export const WATERMARK_POSITION_OPTIONS: readonly {
  value: WatermarkPosition;
  label: string;
}[] = [
  { value: "bottom-right", label: "Kanan Bawah" },
  { value: "bottom-left", label: "Kiri Bawah" },
  { value: "top-right", label: "Kanan Atas" },
  { value: "top-left", label: "Kiri Atas" },
] as const;

export const EXPORT_FORMAT_OPTIONS: readonly {
  value: ExportImageFormat;
  label: string;
  ext: string;
}[] = [
  { value: "image/jpeg", label: "JPG (Default)", ext: "jpg" },
  { value: "image/png", label: "PNG", ext: "png" },
  { value: "image/webp", label: "WEBP", ext: "webp" },
] as const;

export const SHOWROOM_LOGO_PATH = "/images/logo-rh-new.png";

let cachedLogoPromise: Promise<HTMLImageElement | null> | null = null;

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src}`));
    img.src = src;
  });
}

export function loadShowroomLogo(): Promise<HTMLImageElement | null> {
  if (!cachedLogoPromise) {
    cachedLogoPromise = loadImageElement(SHOWROOM_LOGO_PATH).catch(() => null);
  }
  return cachedLogoPromise;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draws the official semi-transparent RH Autocars Solo badge at the chosen corner.
 */
export function drawShowroomWatermark(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  logoImg: HTMLImageElement | null,
  position: WatermarkPosition = "bottom-right"
) {
  const baseScale = Math.min(canvasWidth, canvasHeight);
  const margin = Math.max(16, Math.round(baseScale * 0.028));
  const badgeHeight = Math.max(
    48,
    Math.min(110, Math.round(canvasWidth * 0.072))
  );
  const paddingX = Math.round(badgeHeight * 0.34);
  const accentWidth = Math.max(4, Math.round(badgeHeight * 0.08));
  const radius = Math.round(badgeHeight * 0.2);

  // logo-rh-new.png transparent canvas has horizontal artwork centered at 84% x 32%
  const logoCropSx = logoImg ? logoImg.naturalWidth * 0.08 : 0;
  const logoCropSy = logoImg ? logoImg.naturalHeight * 0.34 : 0;
  const logoCropSw = logoImg ? logoImg.naturalWidth * 0.84 : 0;
  const logoCropSh = logoImg ? logoImg.naturalHeight * 0.32 : 0;

  const logoDrawH = Math.round(badgeHeight * 0.56);
  const logoDrawW = logoImg
    ? Math.round(logoDrawH * (logoCropSw / logoCropSh))
    : 0;

  const titleFontSize = Math.max(13, Math.round(badgeHeight * 0.27));
  const subFontSize = Math.max(9, Math.round(badgeHeight * 0.165));

  ctx.font = `700 ${titleFontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const titleText = "RH AUTOCARS SOLO";
  const titleMetrics = ctx.measureText(titleText);

  ctx.font = `600 ${subFontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  const subText = "SPECIALIST PREMIUM CARS";
  const subMetrics = ctx.measureText(subText);

  const textBlockWidth = Math.max(titleMetrics.width, subMetrics.width);
  const dividerGap = logoImg ? Math.round(badgeHeight * 0.24) : 0;
  const badgeWidth = Math.min(
    canvasWidth - margin * 2,
    Math.round(
      accentWidth +
        paddingX +
        logoDrawW +
        (logoImg ? dividerGap * 2 + 1 : 0) +
        textBlockWidth +
        paddingX
    )
  );

  const isLeft = position === "bottom-left" || position === "top-left";
  const isTop = position === "top-left" || position === "top-right";

  const badgeX = isLeft ? margin : canvasWidth - margin - badgeWidth;
  const badgeY = isTop ? margin : canvasHeight - margin - badgeHeight;

  ctx.save();
  drawRoundedRectPath(ctx, badgeX, badgeY, badgeWidth, badgeHeight, radius);
  ctx.fillStyle = "rgba(9, 9, 11, 0.84)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = Math.max(1, Math.round(badgeHeight * 0.02));
  ctx.stroke();

  ctx.clip();

  // Amber Gold left accent bar (#F59E0B)
  ctx.fillStyle = "#F59E0B";
  ctx.fillRect(badgeX, badgeY, accentWidth, badgeHeight);

  // Subtle top amber hairline
  ctx.fillStyle = "rgba(245, 158, 11, 0.45)";
  ctx.fillRect(
    badgeX,
    badgeY,
    badgeWidth,
    Math.max(1, Math.round(badgeHeight * 0.025))
  );

  let cursorX = badgeX + accentWidth + paddingX;

  if (logoImg && logoDrawW > 0) {
    const logoY = badgeY + Math.round((badgeHeight - logoDrawH) / 2);
    ctx.drawImage(
      logoImg,
      logoCropSx,
      logoCropSy,
      logoCropSw,
      logoCropSh,
      cursorX,
      logoY,
      logoDrawW,
      logoDrawH
    );

    cursorX += logoDrawW + dividerGap;

    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.fillRect(
      cursorX,
      badgeY + Math.round(badgeHeight * 0.22),
      1,
      Math.round(badgeHeight * 0.56)
    );

    cursorX += dividerGap + 1;
  }

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  ctx.font = `700 ${titleFontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = "#FAFAFA";
  ctx.fillText(titleText, cursorX, badgeY + Math.round(badgeHeight * 0.41));

  ctx.font = `600 ${subFontSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillStyle = "#F59E0B";
  ctx.fillText(subText, cursorX, badgeY + Math.round(badgeHeight * 0.67));

  ctx.restore();
}

export function exportCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportImageFormat,
  quality = 0.92
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("Gagal mengekspor gambar dari canvas."));
      },
      format,
      format === "image/png" ? undefined : quality
    );
  });
}

export function buildWatermarkedFilename(
  originalName: string,
  format: ExportImageFormat
): string {
  const base = originalName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  const ext =
    EXPORT_FORMAT_OPTIONS.find((item) => item.value === format)?.ext ?? "jpg";
  return `${base || "unit"}-rh-autocars.${ext}`;
}
