import React, { useState, useEffect, useRef } from "react";
import { X, ZoomIn, ZoomOut, RotateCw, Check, RefreshCw, Crop, Minimize } from "lucide-react";

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedBase64: string) => void;
  onCancel: () => void;
}

type AspectRatio = "1:1" | "3:4" | "2:3";

export default function ImageCropper({ imageSrc, onCropComplete, onCancel }: ImageCropperProps) {
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("3:4");
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isLayingOut, setIsLayingOut] = useState<boolean>(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  // Resolution constants for output quality
  const targetWidths: Record<AspectRatio, number> = {
    "1:1": 600,
    "3:4": 600,
    "2:3": 600,
  };

  const targetHeights: Record<AspectRatio, number> = {
    "1:1": 600,
    "3:4": 800,
    "2:3": 900,
  };

  // Pre-load the image
  useEffect(() => {
    setIsLayingOut(true);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = () => {
      imageRef.current = img;
      setIsLayingOut(false);
      resetParams();
    };
    img.onerror = () => {
      console.error("Failed to load source image for cropping.");
      setIsLayingOut(false);
    };
  }, [imageSrc]);

  // Keep drawing canvas on param changes
  useEffect(() => {
    drawCanvas();
  }, [aspectRatio, zoom, rotation, pan, isLayingOut]);

  const resetParams = () => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
  };

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || isLayingOut) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const canvasWidth = targetWidths[aspectRatio];
    const canvasHeight = targetHeights[aspectRatio];

    // Configure high-DPI canvas sizes
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Fill with pristine white background (ideal for apparel catalog separation)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.save();
    
    // Move coordinate origin to canvas center
    ctx.translate(canvasWidth / 2, canvasHeight / 2);

    // Apply rotation
    ctx.rotate((rotation * Math.PI) / 180);

    // Calculate baseline fitting scale (Contain mode relative to rotated viewport)
    const isRotated90or270 = rotation % 180 !== 0;
    const imgW = isRotated90or270 ? img.height : img.width;
    const imgH = isRotated90or270 ? img.width : img.height;

    const fitScale = Math.min(canvasWidth / imgW, canvasHeight / imgH);
    const baseW = img.width * fitScale;
    const baseH = img.height * fitScale;

    // Apply zoom
    ctx.scale(zoom, zoom);

    // Apply pan coordinates
    ctx.translate(pan.x, pan.y);

    // Draw the image centered around the origin (0,0)
    ctx.drawImage(img, -baseW / 2, -baseH / 2, baseW, baseH);

    ctx.restore();
  };

  // Pointer gesture handlers mapping pointer coordinates to canvas spaces
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!canvasRef.current || isLayingOut) return;

    // Set active pointer capture to handle drags out of bounds smoothly
    e.currentTarget.setPointerCapture(e.pointerId);

    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || isLayingOut) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const dxScreen = e.clientX - dragStartRef.current.x;
    const dyScreen = e.clientY - dragStartRef.current.y;

    // Map screen drag pixels to canvas coordinate resolution ratios
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const dxCanvas = dxScreen * scaleX;
    const dyCanvas = dyScreen * scaleY;

    // Account for current rotation angle when dragging the canvas
    const angleRad = -(rotation * Math.PI) / 180;
    const cosVal = Math.cos(angleRad);
    const sinVal = Math.sin(angleRad);

    const mappedDx = (dxCanvas * cosVal - dyCanvas * sinVal) / zoom;
    const mappedDy = (dxCanvas * sinVal + dyCanvas * cosVal) / zoom;

    setPan({
      x: dragStartRef.current.panX + mappedDx,
      y: dragStartRef.current.panY + mappedDy,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  };

  const handleApplyCrop = () => {
    const canvas = canvasRef.current;
    if (!canvas || isLayingOut) return;

    // Export with high-fidelity compression standard 
    const result = canvas.toDataURL("image/jpeg", 0.92);
    onCropComplete(result);
  };

  const rotate90 = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  return (
    <div className="fixed inset-0 bg-[#1e1b4b]/85 z-9999 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-xl rounded-2xl border border-purple-100 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-purple-50/70 to-indigo-50/40 border-b border-purple-100 flex items-center justify-between">
          <div>
            <h3 className="font-sans text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Crop className="h-4.5 w-4.5 text-violet-600" />
              Interactive Clothes Crop
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">Position, zoom, and fit clothes for catalog look</p>
          </div>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-slate-600 rounded-lg p-1.5 hover:bg-slate-100 transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Dynamic Cropper Area */}
        <div className="p-6 flex-1 flex flex-col items-center justify-center bg-slate-50/40">
          {isLayingOut ? (
            <div className="flex flex-col items-center gap-3 py-16">
              <RefreshCw className="h-8 w-8 text-violet-500 animate-spin" />
              <p className="text-xs font-semibold text-slate-500">Formulating image layers...</p>
            </div>
          ) : (
            <div className="relative w-full flex justify-center">
              {/* Crop Box Container */}
              <div
                className="relative cursor-grab active:cursor-grabbing overflow-hidden border border-purple-200/80 rounded-xl shadow-xl bg-white select-none transition-shadow max-w-[320px] md:max-w-[350px] w-full"
                style={{
                  aspectRatio: aspectRatio === "1:1" ? "1" : aspectRatio === "3:4" ? "3/4" : "2/3",
                }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                {/* Visual HTML5 Canvas representing the crops active frames */}
                <canvas
                  ref={canvasRef}
                  className="w-full h-full object-cover pointer-events-none"
                />

                {/* Gridlines Overlay for rule-of-thirds fashion centering */}
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                  <div className="border-r border-b border-white/35"></div>
                  <div className="border-r border-b border-white/35"></div>
                  <div className="border-b border-white/35"></div>
                  <div className="border-r border-b border-white/35"></div>
                  <div className="border-r border-b border-white/35"></div>
                  <div className="border-b border-white/35"></div>
                  <div className="border-r border-white/35"></div>
                  <div className="border-r border-white/35"></div>
                  <div></div>
                </div>

                {/* Subtly Glowing Border Overlay */}
                <div className="absolute inset-0 border-[3px] border-white/70 pointer-events-none rounded-xl" />
                <div className="absolute inset-0 border border-violet-500/80 pointer-events-none rounded-xl" />
              </div>

              {/* Pan tip */}
              <div className="absolute -bottom-7 text-[10px] font-semibold text-purple-600/90 font-mono tracking-wide">
                ← Drag inside the frame to center garment →
              </div>
            </div>
          )}
        </div>

        {/* Interactive Controls Panel */}
        <div className="px-6 py-5 bg-slate-100/50 border-t border-purple-100 space-y-4">
          
          {/* Controls: Ratios + Rotation */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Aspect Ratios Selector */}
            <div className="space-y-1">
              <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                Aspect Presets
              </span>
              <div className="flex bg-slate-200/60 p-1 rounded-lg gap-1 border border-slate-200">
                {(["1:1", "3:4", "2:3"] as AspectRatio[]).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                      aspectRatio === ratio
                        ? "bg-white text-violet-700 shadow-xs border border-purple-100"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/30"
                    }`}
                  >
                    {ratio === "1:1" ? "Square (1:1)" : ratio === "3:4" ? "Standard (3:4)" : "Tall (2:3)"}
                  </button>
                ))}
              </div>
            </div>

            {/* Utility buttons */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={rotate90}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-purple-200 bg-white hover:bg-purple-50 text-slate-700 hover:text-violet-700 text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95"
                title="Rotate 90 degrees clockwise"
              >
                <RotateCw className="h-4 w-4 text-violet-500" />
                <span>Rotate 90°</span>
              </button>

              <button
                type="button"
                onClick={resetParams}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95"
                title="Restore default positioning"
              >
                <RefreshCw className="h-4 w-4 text-slate-400" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Controls: Zoom slider */}
          <div className="space-y-1 bg-white p-3.5 rounded-xl border border-purple-100">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              <span>Zoom Scale</span>
              <span className="text-violet-600 font-semibold">{zoom.toFixed(1)}x</span>
            </div>
            <div className="flex items-center gap-3 mt-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, z - 0.1))}
                className="text-slate-400 hover:text-slate-700"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 accent-violet-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, z + 0.1))}
                className="text-slate-400 hover:text-slate-700"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer actions */}
        <div className="px-6 py-4 bg-white border-t border-purple-50 flex items-center justify-end gap-3.5">
          <button
            onClick={onCancel}
            className="px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-all cursor-pointer active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={handleApplyCrop}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all text-xs font-semibold cursor-pointer select-none active:scale-95"
          >
            <Check className="h-4 w-4" />
            Apply Beautiful Crop
          </button>
        </div>
      </div>
    </div>
  );
}
