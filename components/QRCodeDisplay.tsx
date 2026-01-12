import React, { useEffect, useRef } from 'react';
import qrcode from 'qrcode';

interface QRCodeDisplayProps {
  text: string;
  size?: number;
}

const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ text, size = 256 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvasRef.current) {
      qrcode.toCanvas(canvasRef.current, text, {
        width: size,
        color: {
          dark: '#000000', // Dark modules
          light: '#FFFFFF' // Light modules
        }
      }, (error) => {
        if (error) console.error('QR code generation failed:', error);
      });
    }
  }, [text, size]);

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-white rounded-lg shadow-inner">
      <canvas ref={canvasRef} className="rounded-md" />
      <p className="mt-4 text-gray-800 text-sm">Scan to join or use code below.</p>
    </div>
  );
};

export default QRCodeDisplay;
