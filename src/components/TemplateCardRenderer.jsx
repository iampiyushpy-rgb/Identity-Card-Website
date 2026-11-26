import React, { useMemo, useState, useEffect } from 'react';
import { fillSvgPlaceholders, resolveStudentFieldValue } from '../utils/svgTemplateParser';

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
  const cardHeight = Math.round(width / aspectRatio);
  const fields = Array.isArray(mapping.fields) ? mapping.fields : [];
  const photoBox = mapping.photoBox || null;

  const [dragState, setDragState] = useState(null);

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
      onClick={() => interactive && onSelectItem?.(null)}
      style={{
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
            objectFit: 'contain',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      ) : null}

      {/* Student Portrait Photo Slot */}
      {photoBox && (
        <div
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

        const fontSizePx = Math.max(9, Number(((cardHeight * (field.fontSizePct || 2.8)) / 100).toFixed(1)));
        const isSelected = interactive && selectedId === field.id;

        return (
          <div
            key={field.id}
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
              lineHeight: 1.25,
              fontWeight: field.fontWeight || 700,
              color: field.color || '#111827',
              textAlign: field.align || 'left',
              zIndex: isSelected ? 6 : 4,
              cursor: interactive ? 'grab' : 'default',
              outline: isSelected
                ? '1.5px dashed #4f46e5'
                : interactive
                ? '1px dashed rgba(79,70,229,0.28)'
                : 'none',
              background: isSelected ? 'rgba(79, 70, 229, 0.08)' : 'transparent',
              borderRadius: '3px',
              padding: interactive ? '1px 3px' : 0,
              wordBreak: 'break-word',
            }}
          >
            {displayValue || `[${field.label}]`}
          </div>
        );
      })}
    </div>
  );
};

export default TemplateCardRenderer;
