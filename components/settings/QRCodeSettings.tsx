import React, { useState, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Copy, RefreshCw, QrCode, FileText } from 'lucide-react';
import { jsPDF } from 'jspdf';

interface QRCodeSettingsProps {
    clinicSlug: string;
}

export const QRCodeSettings: React.FC<QRCodeSettingsProps> = ({ clinicSlug }) => {
    const [fgColor, setFgColor] = useState('#000000');
    const [bgColor, setBgColor] = useState('#ffffff');
    const [size, setSize] = useState(256);
    const [includeMargin, setIncludeMargin] = useState(true);
    const [pdfMessage, setPdfMessage] = useState("Conecte-se conosco! Escaneie o QR Code para acessar nossa página exclusiva, agendar horários e acompanhar nossas novidades.");

    const canvasRef = useRef<HTMLDivElement>(null);

    // URL da página pública
    // Em produção, isso deve ser o domínio real. Assumindo fisionline.com.br baseado no código existente.
    const publicUrl = `https://fisionline.com.br/${clinicSlug}`;
    const qrCodeUrl = `${publicUrl}?utm_source=qrcode`;

    const downloadQRCode = () => {
        const canvas = canvasRef.current?.querySelector('canvas');
        if (canvas) {
            const url = canvas.toDataURL('image/png');
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `qrcode-${clinicSlug}.png`;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
        }
    };

    const copyLink = () => {
        navigator.clipboard.writeText(publicUrl);
        alert('Link copiado!');
    };

    const generatePDF = () => {
        const doc = new jsPDF();
        const canvas = canvasRef.current?.querySelector('canvas');

        if (!canvas) return;

        // Load Logo
        const img = new Image();
        img.src = '/logo.png';
        img.onload = () => {
            // Logo dimensions
            const logoWidth = 40;
            const logoHeight = (img.height * logoWidth) / img.width;
            const pageWidth = doc.internal.pageSize.getWidth();
            const centerX = pageWidth / 2;

            // Add Logo
            doc.addImage(img, 'PNG', centerX - (logoWidth / 2), 20, logoWidth, logoHeight);

            // Add Title/Message
            doc.setFontSize(16);
            doc.setTextColor(40, 40, 40);
            // Split text to wrap
            const splitText = doc.splitTextToSize(pdfMessage, 160);
            doc.text(splitText, centerX, 20 + logoHeight + 15, { align: 'center' });

            // Add QR Code
            const qrDataUrl = canvas.toDataURL('image/png');
            const qrSize = 80;
            // Position QR below text. Calculate text height.
            const textHeight = splitText.length * 7; // Approx height per line
            const qrY = 20 + logoHeight + 20 + textHeight;

            doc.addImage(qrDataUrl, 'PNG', centerX - (qrSize / 2), qrY, qrSize, qrSize);

            // Footer
            doc.setFontSize(10);
            doc.setTextColor(100, 100, 100);
            doc.text(publicUrl, centerX, qrY + qrSize + 10, { align: 'center' });

            doc.save(`Fisionline-QRCode-${clinicSlug}.pdf`);
        };

        img.onerror = () => {
            // Fallback without logo if missing
            alert('Erro ao carregar a logo (certifique-se que /logo.png existe). Gerando sem logo.');

            const pageWidth = doc.internal.pageSize.getWidth();
            const centerX = pageWidth / 2;

            doc.setFontSize(16);
            doc.setTextColor(40, 40, 40);
            const splitText = doc.splitTextToSize(pdfMessage, 160);
            doc.text(splitText, centerX, 40, { align: 'center' });

            const qrDataUrl = canvas.toDataURL('image/png');
            const qrSize = 80;
            const textHeight = splitText.length * 7;
            const qrY = 40 + 10 + textHeight;

            doc.addImage(qrDataUrl, 'PNG', centerX - (qrSize / 2), qrY, qrSize, qrSize);
            doc.save(`Fisionline-QRCode-${clinicSlug}.pdf`);
        };

    };

    return (
        <div className="space-y-8 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-100 pb-6 mb-6">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-[#1A0DAB]">
                        <QrCode size={24} />
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">Gerar QR Code</h3>
                        <p className="text-sm text-slate-500 mt-1">Crie e personalize o QR Code para compartilhar sua clínica.</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {/* Configurações */}
                <div className="space-y-8">

                    <div className="space-y-4">
                        <h4 className="text-base font-bold text-slate-700">Link de Destino</h4>
                        <div className="flex items-center gap-3">
                            <input
                                type="text"
                                value={publicUrl}
                                readOnly
                                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium text-slate-500 truncate outline-none"
                            />
                            <button
                                onClick={copyLink}
                                className="p-3 bg-indigo-50 text-[#1A0DAB] rounded-xl hover:bg-indigo-100 transition-colors"
                                title="Copiar Link"
                            >
                                <Copy size={20} />
                            </button>
                        </div>
                    </div>

                    <div className="h-px bg-slate-100"></div>

                    <div className="space-y-6">
                        <h4 className="text-base font-bold text-slate-700">Personalização</h4>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-3">
                                <label className="text-sm font-bold text-slate-600 block">Cor do QR Code</label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={fgColor}
                                        onChange={(e) => setFgColor(e.target.value)}
                                        className="w-12 h-12 rounded-xl border-none cursor-pointer bg-transparent"
                                    />
                                    <span className="text-sm font-medium text-slate-500 uppercase">{fgColor}</span>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-sm font-bold text-slate-600 block">Cor de Fundo</label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        value={bgColor}
                                        onChange={(e) => setBgColor(e.target.value)}
                                        className="w-12 h-12 rounded-xl border-none cursor-pointer bg-transparent"
                                    />
                                    <span className="text-sm font-medium text-slate-500 uppercase">{bgColor}</span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <label className="text-sm font-bold text-slate-600">Tamanho</label>
                                <span className="text-sm text-slate-400">{size}px</span>
                            </div>
                            <input
                                type="range"
                                min="128"
                                max="512"
                                step="32"
                                value={size}
                                onChange={(e) => setSize(Number(e.target.value))}
                                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                        </div>
                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="margin"
                                checked={includeMargin}
                                onChange={(e) => setIncludeMargin(e.target.checked)}
                                className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300"
                            />
                            <label htmlFor="margin" className="text-sm font-medium text-slate-700 select-none cursor-pointer">
                                Incluir Margem
                            </label>
                        </div>
                    </div>

                    <div className="h-px bg-slate-100"></div>

                    {/* Configuração do PDF */}
                    <div className="space-y-4">
                        <h4 className="text-base font-bold text-slate-700">Exportação para PDF</h4>
                        <div className="space-y-2">
                            <label className="text-sm font-bold text-slate-600">Frase Personalizada (apenas para PDF)</label>
                            <textarea
                                value={pdfMessage}
                                onChange={(e) => setPdfMessage(e.target.value)}
                                rows={3}
                                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
                            />
                            <p className="text-xs text-slate-400">Essa frase será exibida no topo do arquivo A4, logo abaixo da logo.</p>
                        </div>
                    </div>


                </div>

                {/* Preview */}
                <div className="flex flex-col items-center justify-center p-8 bg-slate-50 rounded-[32px] border border-slate-200">
                    <div className="bg-white p-6 rounded-2xl shadow-sm mb-6" ref={canvasRef}>
                        <QRCodeCanvas
                            value={qrCodeUrl}
                            size={size}
                            fgColor={fgColor}
                            bgColor={bgColor}
                            level={"H"}
                            includeMargin={includeMargin}
                        />
                    </div>

                    <div className="flex flex-col gap-3 w-full max-w-xs">
                        <button
                            onClick={downloadQRCode}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold text-sm shadow-sm hover:bg-slate-50 transition-all active:scale-95"
                        >
                            <Download size={18} /> Baixar Imagem (PNG)
                        </button>

                        <button
                            onClick={generatePDF}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-red-900/10 hover:bg-red-700 transition-all active:scale-95"
                        >
                            <FileText size={18} /> Baixar Cartaz PDF
                        </button>
                    </div>

                    <p className="text-xs text-slate-400 mt-6 text-center max-w-xs">
                        O recurso de PDF gera um cartaz A4 pronto para impressão, com a logo do sistema e sua frase personalizada.
                    </p>
                </div>
            </div>
        </div>
    );
};
