"use client";

import { QRCodeSVG } from "qrcode.react";

interface PaymentQRCodeProps {
  url: string;
  size?: number;
}

export default function PaymentQRCode({ url, size = 200 }: PaymentQRCodeProps) {
  return (
    <div className="inline-flex p-4 bg-white rounded-2xl shadow-sm">
      <QRCodeSVG
        value={url}
        size={size}
        level="M"
        includeMargin={false}
        bgColor="#ffffff"
        fgColor="#000000"
      />
    </div>
  );
}
