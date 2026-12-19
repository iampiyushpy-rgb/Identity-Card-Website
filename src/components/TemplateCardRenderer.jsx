import React, { useMemo, useState, useEffect } from 'react';
import { fillSvgPlaceholders, resolveStudentFieldValue, ensureCustomFontsLoaded } from '../utils/svgTemplateParser';

const DETAIL_LIGHT_GUARD_KEYS = new Set([
  'father_name',
  'mother_name',
  'dob',
  'blood_group',
  'emergency_contact',
  'address',
  'admission_number',
  'photo_number',
  'email',
  'qualification',
  'joining_date',
]);

function parseRgbColor(colorStr) {
  const s = String(colorStr || '').trim().toLowerCase();
  if (!s) return null;
  if (s.startsWith('#')) {
    let hex = s.slice(1);
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    if (hex.length === 6 && /^[0-9a-f]{6}$/i.test(hex)) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
  }
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(s);
  if (m) {
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }
  if (s === 'white') return [255, 255, 255];
  return null;
}

function getLuminance(rgb) {
  if (!rgb) return 0;
  return 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
}

function isVeryLightColor(colorStr) {
  const rgb = parseRgbColor(colorStr);
  return rgb ? getLuminance(rgb) >= 225 : false;
}

/**
 * Inserts line-break opportunities (<wbr />) right after commas so long
 * comma-separated values (like addresses) wrap cleanly after ',' instead of
 * splitting mid-word.
 */
function renderTextWithCommaBreaks(text) {
  const str = String(text ?? '');
  if (!str.includes(',')) return str;
  return str.split(/(,\s*)/).map((token, idx) =>
    token.startsWith(',') ? (
      <React.Fragment key={idx}>
        {token}
        <wbr />
      </React.Fragment>
    ) : (
      <React.Fragment key={idx}>{token}</React.Fragment>
    )
  );
}

/**
 * Renders an uploaded SVG or raster (PNG/JPG/WEBP) ID card template for one side,
 * automatically filling the student's photo and detected text fields proportionally.
 */
export const TemplateCardRenderer = ({
  template,
  side = 'front',
  student,
  school,
  width = 320,
  height = null,
  overrideMapping = null,
  overrideBackgroundUrl = null,
  overrideSvgContent = '',
  showPlaceholders = false,
  interactive = false,
  selectedId = null,
  onSelectItem = null,
  onUpdateField = null,
  onUpdatePhotoBox = null,
  className = '',
}) => {
  const mapping = useMemo(() => {
    if (overrideMapping) return overrideMapping;
    return template?.field_mappings?.[side] || {};
  }, [overrideMapping, template, side]);

  const bgUrl =
    overrideBackgroundUrl !== null
      ? overrideBackgroundUrl
      : side === 'front'
      ? template?.front_template
      : template?.back_template;

  const rawSvg =
    overrideSvgContent ||
    (side === 'front' ? template?.front_svg_content : template?.back_svg_content) ||
    '';

  const filledSvg = useMemo(() => {
    if (!rawSvg) return '';
    return fillSvgPlaceholders(rawSvg, student, school, showPlaceholders);
  }, [rawSvg, student, school, showPlaceholders]);

  const aspectRatio = Number(mapping.aspectRatio) || (template?.layout === 'horizontal' ? 1.586 : 0.6538);
  const cardHeight =
    height && Number(height) > 0 ? Math.round(Number(height)) : Math.round(width / aspectRatio);
  const fields = Array.isArray(mapping.fields) ? mapping.fields : [];
  const photoBox = mapping.photoBox || null;

  const [dragState, setDragState] = useState(null);
  const [bgCanvasSampler, setBgCanvasSampler] = useState(null);

  useEffect(() => {
    ensureCustomFontsLoaded();
  }, [mapping.fontFamily]);

  useEffect(() => {
    let cancelled = false;
    if (!bgUrl || filledSvg) {
      setBgCanvasSampler(null);
      return undefined;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      try {
        const w = Math.min(360, img.naturalWidth || 360);
        const h = Math.max(1, Math.round((w * (img.naturalHeight || 540)) / (img.naturalWidth || 360)));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        // Probe once to confirm CORS allows reading pixels
        ctx.getImageData(0, 0, 1, 1);
        setBgCanvasSampler(() => (xPct, yPct) => {
          try {
            const px = Math.max(0, Math.min(w - 1, Math.round((Number(xPct) / 100) * w)));
            const py = Math.max(0, Math.min(h - 1, Math.round((Number(yPct) / 100) * h)));
            const patch = ctx.getImageData(
              Math.max(0, px - 2),
              Math.max(0, py - 2),
              Math.min(12, w - Math.max(0, px - 2)),
              Math.min(6, h - Math.max(0, py - 2))
            ).data;
            let totalLum = 0;
            let count = 0;
            for (let i = 0; i < patch.length; i += 4) {
              totalLum += 0.299 * patch[i] + 0.587 * patch[i + 1] + 0.114 * patch[i + 2];
              count += 1;
            }
            return count > 0 ? totalLum / count : null;
          } catch {
            return null;
          }
        });
      } catch {
        setBgCanvasSampler(null);
      }
    };
    img.onerror = () => {
      if (!cancelled) setBgCanvasSampler(null);
    };
    img.src = bgUrl;

    return () => {
      cancelled = true;
    };
  }, [bgUrl, filledSvg]);

  useEffect(() => {
    if (!dragState || !interactive) return undefined;

    const handleMove = (e) => {
      const dxPct = ((e.clientX - dragState.startClientX) / width) * 100;
      const dyPct = ((e.clientY - dragState.startClientY) / cardHeight) * 100;

      if (dragState.kind === 'field' && onUpdateField) {
        const nextX = Number(Math.max(1, Math.min(92, dragState.origX + dxPct)).toFixed(2));
        const nextY = Number(Math.max(1, Math.min(94, dragState.origY + dyPct)).toFixed(2));
        onUpdateField(dragState.id, { xPct: nextX, yPct: nextY });
      } else if (dragState.kind === 'photo-move' && onUpdatePhotoBox) {
        const nextX = Number(Math.max(0, Math.min(100 - dragState.origW, dragState.origX + dxPct)).toFixed(2));
        const nextY = Number(Math.max(0, Math.min(100 - dragState.origH, dragState.origY + dyPct)).toFixed(2));
        onUpdatePhotoBox({ xPct: nextX, yPct: nextY });
      } else if (dragState.kind === 'photo-resize' && onUpdatePhotoBox) {
        const nextW = Number(Math.max(10, Math.min(100 - dragState.origX, dragState.origW + dxPct)).toFixed(2));
        const nextH = Number(Math.max(10, Math.min(100 - dragState.origY, dragState.origH + dyPct)).toFixed(2));
        onUpdatePhotoBox({ widthPct: nextW, heightPct: nextH });
      }
    };

    const handleUp = () => setDragState(null);

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragState, interactive, width, cardHeight, onUpdateField, onUpdatePhotoBox]);

  const studentInitial = student?.first_name ? student.first_name[0].toUpperCase() : 'S';
  const studentName = resolveStudentFieldValue('full_name', student, school, false) || 'Student';

  return (
    <div
      className={className}
      onClick={(e) => {
        if (interactive && e.target === e.currentTarget) {
          onSelectItem?.(null);
        }
      }}
      style={{
        boxSizing: 'border-box',
        width: `${width}px`,
        height: `${cardHeight}px`,
        minHeight: `${cardHeight}px`,
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '14px',
        background: '#ffffff',
        border: '2px solid #cbd5e1',
        boxShadow: '0 20px 45px rgba(0, 0, 0, 0.35)',
        flexShrink: 0,
        fontFamily: mapping.fontFamily || 'var(--font-family)',
        userSelect: dragState ? 'none' : 'auto',
      }}
    >
      {/* Underlying Vector SVG OR Raster Image Template */}
      {filledSvg ? (
        <div
          dangerouslySetInnerHTML={{ __html: filledSvg }}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      ) : bgUrl ? (
        <img
          src={bgUrl}
          alt={`${side} ID template`}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: height ? 'fill' : 'contain',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      ) : null}

      {/* Student Portrait Photo Slot */}
      {photoBox && (
        <div
          onClick={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            onSelectItem?.('photoBox');
          }}
          onPointerDown={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            onSelectItem?.('photoBox');
            setDragState({
              kind: 'photo-move',
              startClientX: e.clientX,
              startClientY: e.clientY,
              origX: photoBox.xPct,
              origY: photoBox.yPct,
              origW: photoBox.widthPct,
              origH: photoBox.heightPct,
            });
          }}
          style={{
            position: 'absolute',
            left: `${photoBox.xPct}%`,
            top: `${photoBox.yPct}%`,
            width: `${photoBox.widthPct}%`,
            height: `${photoBox.heightPct}%`,
            borderRadius: `${photoBox.borderRadius ?? 4}px`,
            overflow: 'hidden',
            zIndex: 3,
            cursor: interactive ? 'grab' : 'default',
            outline: interactive && selectedId === 'photoBox' ? '2px dashed #4f46e5' : interactive ? '1px dashed rgba(79,70,229,0.45)' : 'none',
            background: student?.photo ? 'transparent' : 'rgba(79, 70, 229, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {student?.photo ? (
            <img
              src={student.photo}
              alt={studentName}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                pointerEvents: 'none',
              }}
            />
          ) : (
            <span
              style={{
                fontWeight: 800,
                fontSize: `${Math.max(16, Math.round(width * 0.08))}px`,
                color: '#4f46e5',
                pointerEvents: 'none',
              }}
            >
              {studentInitial}
            </span>
          )}

          {interactive && (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelectItem?.('photoBox');
                setDragState({
                  kind: 'photo-resize',
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: photoBox.xPct,
                  origY: photoBox.yPct,
                  origW: photoBox.widthPct,
                  origH: photoBox.heightPct,
                });
              }}
              title="Drag corner to resize photo box"
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: '14px',
                height: '14px',
                background: '#4f46e5',
                borderTopLeftRadius: '4px',
                cursor: 'nwse-resize',
                border: '1.5px solid #ffffff',
              }}
            />
          )}
        </div>
      )}

      {/* Auto-Detected & Mapped Text Fields */}
      {fields.map((field) => {
        const displayValue = resolveStudentFieldValue(field.fieldKey, student, school, showPlaceholders);
        if (!displayValue && !interactive) return null;
        const formattedValue = renderTextWithCommaBreaks(displayValue);

        const fontSizePx = Math.max(4.5, Number(((cardHeight * (field.fontSizePct || 2.8)) / 100).toFixed(1)));
        const isSelected = interactive && selectedId === field.id;

        let resolvedValueColor = field.color || '#111827';
        if (isVeryLightColor(resolvedValueColor)) {
          const bgLum = bgCanvasSampler ? bgCanvasSampler(field.xPct, field.yPct) : null;
          if (bgLum !== null) {
            if (bgLum > 175) resolvedValueColor = '#111827';
          } else if (DETAIL_LIGHT_GUARD_KEYS.has(field.fieldKey)) {
            resolvedValueColor = '#111827';
          }
        }

        let resolvedLabelColor = field.labelColor || resolvedValueColor;
        if (field.labelColor && isVeryLightColor(resolvedLabelColor)) {
          const bgLum = bgCanvasSampler ? bgCanvasSampler(field.xPct, field.yPct) : null;
          if (bgLum !== null) {
            if (bgLum > 175) resolvedLabelColor = '#111827';
          } else if (DETAIL_LIGHT_GUARD_KEYS.has(field.fieldKey)) {
            resolvedLabelColor = '#111827';
          }
        }

        return (
          <div
            key={field.id}
            onClick={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectItem?.(field.id);
            }}
            onPointerDown={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              onSelectItem?.(field.id);
              setDragState({
                kind: 'field',
                id: field.id,
                startClientX: e.clientX,
                startClientY: e.clientY,
                origX: field.xPct,
                origY: field.yPct,
              });
            }}
            style={{
              position: 'absolute',
              left: `${field.xPct}%`,
              top: `${field.yPct}%`,
              maxWidth: `${field.maxWidthPct || 65}%`,
              fontSize: `${fontSizePx}px`,
              fontFamily: field.fontFamily || mapping.fontFamily || undefined,
              lineHeight: 1.25,
              fontWeight: field.fontWeight || 700,
              color: resolvedValueColor,
              textAlign: field.align || 'left',
              zIndex: isSelected ? 10 : 4,
              pointerEvents: interactive ? 'auto' : undefined,
              cursor: interactive ? 'grab' : 'default',
              outline: isSelected
                ? '1.5px dashed #4f46e5'
                : interactive
                ? '1px dashed rgba(79,70,229,0.28)'
                : 'none',
              background: isSelected ? 'rgba(79, 70, 229, 0.08)' : 'transparent',
              borderRadius: '3px',
              padding: interactive ? '1px 3px' : 0,
              minWidth: interactive && !displayValue ? '28px' : undefined,
              minHeight: interactive && !displayValue ? '1.25em' : undefined,
              wordBreak: 'normal',
              overflowWrap: 'break-word',
            }}
          >
            {field.showLabel && field.label ? (
              <>
                <span style={{ color: resolvedLabelColor, marginRight: '4px' }}>
                  {field.label}:
                </span>
                <span style={{ color: resolvedValueColor }}>
                  {formattedValue}
                </span>
              </>
            ) : (
              formattedValue
            )}
          </div>
        );
      })}
    </div>
  );
};

export default TemplateCardRenderer;
