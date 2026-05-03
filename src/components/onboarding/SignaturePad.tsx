import React, { useEffect, useRef, useState, useCallback } from 'react';

interface SignaturePadProps {
  /** İmza her değiştiğinde tetiklenir. Boş ise null gönderilir. */
  onChange?: (dataUrl: string | null) => void;
  /** Çizim çizgi rengi. */
  penColor?: string;
  /** Çizim çizgi kalınlığı (px). */
  penWidth?: number;
  /** Canvas yüksekliği (px). */
  height?: number;
  /** Bilgilendirme mesajı. */
  hint?: string;
}

interface Point {
  x: number;
  y: number;
}

/**
 * Mouse, dokunmatik ve stylus girdilerini destekleyen hafif imza pad bileşeni.
 *
 * - Çizgileri yumuşatmak için iki nokta arası quadratic curve kullanır.
 * - DPR (devicePixelRatio) farkını telafi eder; Retina ekranlarda da net çıkar.
 * - "Boş" tespiti için en az bir tam stroke yapılmış olması gerekir.
 */
const SignaturePad: React.FC<SignaturePadProps> = ({
  onChange,
  penColor = '#0a0a0a',
  penWidth = 2,
  height = 160,
  hint = 'Aşağıdaki alana parmağınız veya farenizle imzanızı atın.'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEmpty, setIsEmpty] = useState(true);
  const lastPointRef = useRef<Point | null>(null);

  const setupCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const cssWidth = container.clientWidth;
    const cssHeight = height;

    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    canvas.height = Math.max(1, Math.round(cssHeight * dpr));

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = penWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = penColor;
    }
  }, [height, penColor, penWidth]);

  useEffect(() => {
    setupCanvasSize();
    const handleResize = () => {
      // Resize anında canvas içeriği temizleniyor; basitlik için içerik korunmuyor.
      setupCanvasSize();
      setIsEmpty(true);
      onChange?.(null);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupCanvasSize]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    setIsDrawing(true);
    const p = getPoint(e);
    lastPointRef.current = p;

    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    // Tek noktalı tıklama da görünür olsun diye küçük bir nokta çiz.
    ctx.arc(p.x, p.y, penWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = penColor;
    ctx.fill();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    const last = lastPointRef.current;
    if (!ctx || !last) return;

    const p = getPoint(e);
    // Smoothing: iki nokta arası orta noktayı kontrol noktası olarak kullan
    const midX = (last.x + p.x) / 2;
    const midY = (last.y + p.y) / 2;

    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.quadraticCurveTo(midX, midY, p.x, p.y);
    ctx.stroke();

    lastPointRef.current = p;
  };

  const finalizeStroke = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    lastPointRef.current = null;

    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsEmpty(false);
    onChange?.(canvas.toDataURL('image/png'));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    finalizeStroke();
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    setIsEmpty(true);
    onChange?.(null);
  };

  return (
    <div className="space-y-2">
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
      <div
        ref={containerRef}
        className="relative w-full rounded-md border-2 border-dashed border-gray-300 bg-white"
        style={{ height }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={(e) => {
            if (isDrawing) handlePointerUp(e);
          }}
          className="w-full h-full touch-none cursor-crosshair rounded-md"
          style={{ touchAction: 'none' }}
        />
        {isEmpty && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-gray-400 text-sm select-none">
            ✍️ İmza
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <span className={`text-xs ${isEmpty ? 'text-gray-400' : 'text-green-600'}`}>
          {isEmpty ? 'Henüz imza eklenmedi' : '✓ İmza eklendi'}
        </span>
        <button
          type="button"
          onClick={clear}
          disabled={isEmpty}
          className="text-xs px-3 py-1 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Temizle
        </button>
      </div>
    </div>
  );
};

export default SignaturePad;
