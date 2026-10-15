import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { X, Printer, Download, Check, ShieldCheck, MapPin } from 'lucide-react';
import { Asset } from '../../types';

interface PrintLabelModalProps {
  asset: Asset;
  onClose: () => void;
}

export const PrintLabelModal: React.FC<PrintLabelModalProps> = ({ asset, onClose }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloaded, setDownloaded] = useState(false);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Generate QR Code containing the internal code and direct lookup link
    const qrPayload = `${window.location.origin}/?code=${encodeURIComponent(asset.internal_code)}`;
    QRCode.toDataURL(qrPayload, {
      width: 256,
      margin: 1,
      color: {
        dark: '#1f2f4a', // bluehawk-navy
        light: '#ffffff'
      },
      errorCorrectionLevel: 'M'
    })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error('Error generating QR:', err));
  }, [asset]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadImage = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.download = `Etiqueta-${asset.internal_code}.png`;
    link.href = qrDataUrl;
    link.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-bluehawk-navy/60 backdrop-blur-sm p-4 overflow-y-auto print:p-0 print:bg-white print:static print:z-auto">
      {/* Container */}
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg border border-bluehawk-line/60 overflow-hidden print:shadow-none print:border-none print:w-full print:max-w-none">
        
        {/* Modal Header - Hidden on print */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-bluehawk-line/60 bg-bluehawk-soft/50 print:hidden">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-bluehawk-blue/10 flex items-center justify-center text-bluehawk-blue font-bold">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-bluehawk-navy text-sm sm:text-base">Etiqueta Adhesiva de Inventario</h3>
              <p className="text-xs text-bluehawk-muted">Formato estándar para identificación de equipos físicos</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-bluehawk-muted hover:text-bluehawk-navy hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Label Area */}
        <div className="p-6 flex flex-col items-center justify-center print:p-0">
          
          <div
            ref={labelRef}
            id="bluehawk-printable-label"
            className="w-full max-w-[420px] bg-white border-2 border-dashed border-bluehawk-line rounded-2xl p-5 shadow-sm print:border-solid print:border-2 print:border-black print:rounded-lg print:shadow-none print:p-4 print:w-[380px] print:mx-auto"
          >
            {/* Header with Logo */}
            <div className="flex items-center justify-between pb-3 border-b border-bluehawk-line/80 print:border-black">
              <div className="flex items-center space-x-2.5">
                <img
                  src="/bluehawk-logo.png"
                  alt="Blue Hawk Technologies"
                  className="h-8 w-auto object-contain"
                />
                <div>
                  <h4 className="font-bold text-xs tracking-wider uppercase text-bluehawk-navy print:text-black">
                    Blue Hawk Technologies
                  </h4>
                  <p className="text-[10px] text-bluehawk-muted font-medium print:text-gray-700">
                    Control de Activos IT & Edificio
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-bluehawk-soft text-bluehawk-blue border border-bluehawk-line print:border-black print:text-black">
                {asset.category?.name || 'Activo'}
              </span>
            </div>

            {/* Middle Section: QR + Asset Essential Data */}
            <div className="flex items-center space-x-4 py-4">
              {/* QR Code */}
              <div className="flex-shrink-0 bg-white p-1 rounded-xl border border-bluehawk-line/80 print:border-black flex flex-col items-center">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`QR ${asset.internal_code}`} className="w-28 h-28 object-contain" />
                ) : (
                  <div className="w-28 h-28 flex items-center justify-center bg-gray-50 text-xs text-gray-400">
                    Generando...
                  </div>
                )}
                <span className="text-[9px] font-semibold text-bluehawk-muted mt-1 uppercase tracking-wider print:text-black">
                  Escanear para ficha
                </span>
              </div>

              {/* Text Info */}
              <div className="flex-1 min-w-0 space-y-1.5">
                <div>
                  <span className="text-[10px] uppercase font-bold text-bluehawk-muted tracking-wider block print:text-black">
                    Código Interno
                  </span>
                  <span className="font-mono font-black text-lg text-bluehawk-deep tracking-tight print:text-black block">
                    {asset.internal_code}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-bluehawk-muted tracking-wider block print:text-black">
                    Equipo / Modelo
                  </span>
                  <p className="text-xs font-semibold text-bluehawk-navy truncate print:text-black">
                    {asset.name}
                  </p>
                  {(asset.brand || asset.model) && (
                    <p className="text-[11px] text-bluehawk-muted font-medium truncate print:text-black">
                      {asset.brand} {asset.model}
                    </p>
                  )}
                </div>

                {asset.serial_number && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-bluehawk-muted tracking-wider block print:text-black">
                      Número de Serie (S/N)
                    </span>
                    <span className="font-mono text-[11px] font-bold text-bluehawk-ink print:text-black">
                      {asset.serial_number}
                    </span>
                  </div>
                )}

                {asset.mac_address && (
                  <div>
                    <span className="text-[9px] uppercase font-bold text-bluehawk-muted tracking-wider block print:text-black">
                      MAC
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-bluehawk-ink print:text-black">
                      {asset.mac_address}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer: Location */}
            <div className="pt-2.5 border-t border-bluehawk-line/80 print:border-black flex items-center justify-between text-[10px] text-bluehawk-ink print:text-black">
              <div className="flex items-center space-x-1 truncate max-w-[280px]">
                <MapPin className="w-3 h-3 text-bluehawk-blue print:text-black flex-shrink-0" />
                <span className="truncate font-medium">
                  {asset.location?.full_path || 'Edificio Blue Hawk'}
                </span>
              </div>
              <span className="font-semibold text-bluehawk-navy flex-shrink-0 print:text-black">
                {asset.status}
              </span>
            </div>
          </div>

          <p className="text-xs text-bluehawk-muted text-center mt-4 print:hidden">
            💡 Consejo: Utiliza papel adhesivo o etiquetas térmicas para adherir al chasis del equipo.
          </p>
        </div>

        {/* Modal Actions - Hidden on print */}
        <div className="px-6 py-4 bg-bluehawk-soft/40 border-t border-bluehawk-line/60 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={handleDownloadImage}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full text-xs font-semibold text-bluehawk-ink bg-white border border-bluehawk-line hover:bg-bluehawk-soft transition-colors"
          >
            {downloaded ? <Check className="w-4 h-4 text-green-600" /> : <Download className="w-4 h-4" />}
            <span>{downloaded ? 'Descargado' : 'Guardar QR (PNG)'}</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-semibold text-bluehawk-muted hover:text-bluehawk-navy hover:bg-white transition-colors"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center space-x-2 px-5 py-2 rounded-full text-xs font-semibold text-white bg-bluehawk-blue hover:bg-bluehawk-deep shadow-md hover:shadow-lg transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Etiqueta</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
