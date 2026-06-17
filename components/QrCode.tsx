"use client";

import { useEffect, useRef, useState } from "react";
import QRCodeLib from "qrcode";

export default function QrCode({
  url,
  size = 120,
}: {
  url: string;
  size?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (canvasRef.current && mounted) {
      QRCodeLib.toCanvas(canvasRef.current, url, {
        width: size,
        margin: 1,
        color: { dark: "#1c1917", light: "#ffffff" },
      });
    }
  }, [url, size, mounted]);

  if (!mounted) {
    return (
      <div
        className="flex items-center justify-center bg-stone-50 rounded-xl"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div className="flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={size}
        height={size}
        style={{
          width: "100%",
          height: "auto",
          maxWidth: size,
          aspectRatio: "1/1",
        }}
        className="rounded-lg"
      />
    </div>
  );
}
