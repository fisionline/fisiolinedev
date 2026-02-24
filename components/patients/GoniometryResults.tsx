import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Download, X } from 'lucide-react';
import { GONIOMETRY_SECTIONS } from './GoniometryForm';

interface GoniometryResultsProps {
    onClose: () => void;
    formData: any;
    patientName: string;
    color: string;
}

export const GoniometryResults: React.FC<GoniometryResultsProps> = ({ onClose, formData, patientName, color }) => {
    // Mocking an evaluation date based on formData or current date if data exists
    const hasData = Object.keys(formData).some(k => k.startsWith('Goniometria_'));

    // In a real app, we would map over an array of saved evaluations. 
    // Here we'll show the current formData as one evaluation if it has data.
    const [expanded, setExpanded] = useState(false);

    const getValue = (section: string, field: string, side: string) => {
        const key = `Goniometria_${section.replace(/\s/g, '')}_${field.replace(/\s/g, '')}_${side}`;
        return formData[key];
    };

    const renderSectionValues = (section: any) => {
        const hasValuesInSection = section.fields.some((field: any) => {
            if (section.type === 'spine') {
                return !!getValue(section.title, field.label, 'Unico');
            }
            return !!getValue(section.title, field.label, 'Direito') || !!getValue(section.title, field.label, 'Esquerdo');
        });

        if (!hasValuesInSection) return null;

        return (
            <div key={section.title} className="mb-6 border-b border-gray-100 pb-4 last:border-0">
                <h4 className="font-bold text-gray-800 mb-2">{section.title}</h4>
                <div className="space-y-2 text-sm text-gray-600">
                    {section.fields.map((field: any) => {
                        if (section.type === 'spine') {
                            const val = getValue(section.title, field.label, 'Unico');
                            if (!val) return null;
                            return (
                                <div key={field.label} className="grid grid-cols-[1fr_auto] gap-2">
                                    <span>{field.label}:</span>
                                    <span className="font-medium text-gray-900">{val}</span>
                                </div>
                            );
                        } else {
                            const valR = getValue(section.title, field.label, 'Direito');
                            const valL = getValue(section.title, field.label, 'Esquerdo');

                            if (!valR && !valL) return null;

                            return (
                                <div key={field.label} className="grid grid-cols-[1fr_auto] gap-2">
                                    <span>{field.label} {valR ? `Direito: ${valR}` : ''} {valL ? `Esquerdo: ${valL}` : ''}:</span>
                                    <span></span> {/* Simple spacer, logic handled in label for now to match image style slightly better or separate lines */}
                                    {/* Re-doing layout based on Image 2: "Flexão Direito: ..." */}
                                </div>
                            );
                        }
                    })}

                    {/* More precise layout matching image 2: 
                       "Flexão: 555"
                       "Extensão: 555"
                    */}
                    {section.fields.map((field: any) => {
                        if (section.type === 'spine') return null; // Handled above

                        const valR = getValue(section.title, field.label, 'Direito');
                        const valL = getValue(section.title, field.label, 'Esquerdo');

                        return (
                            <React.Fragment key={field.label}>
                                {valR && (
                                    <div className="flex justify-between">
                                        <span>{field.label} {section.type === 'limbs' ? 'Direito' : ''}:</span>
                                        <span className="font-medium text-gray-900">{valR}</span>
                                    </div>
                                )}
                                {valL && (
                                    <div className="flex justify-between">
                                        <span>{field.label} {section.type === 'limbs' ? 'Esquerdo' : ''}:</span>
                                        <span className="font-medium text-gray-900">{valL}</span>
                                    </div>
                                )}
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-slideUp flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="p-4 border-b border-gray-100 flex justify-between items-center"
                    style={{ borderTop: `4px solid ${color}` }}>
                    <h3 className="font-bold text-lg text-gray-800" style={{ color: color }}>Goniometria de {patientName}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <X size={24} />
                    </button>
                </div>

                {/* Content List */}
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar bg-gray-50">
                    {hasData || formData.Goniometria_Data ? (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                            <div
                                className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                                onClick={() => setExpanded(!expanded)}
                            >
                                <div className="font-bold text-gray-800 flex items-center gap-2">
                                    {formData.Goniometria_Data ? new Date(formData.Goniometria_Data + 'T00:00:00').toLocaleDateString() : new Date().toLocaleDateString()}
                                    <span className="text-gray-400 text-sm font-normal">– {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button className="text-xs font-medium text-gray-500 hover:text-gray-700 flex items-center gap-1">
                                        Baixar PDF <ChevronDown size={14} /> // Mock drop
                                    </button>
                                </div>
                            </div>

                            {expanded && (
                                <div className="p-6 border-t border-gray-100 animate-fadeIn">
                                    {/* Render all sections that have data */}
                                    {GONIOMETRY_SECTIONS.map(section => renderSectionValues(section))}

                                    {!hasData && !formData.Goniometria_Data && (
                                        <p className="text-center text-gray-400 italic">Nenhum dado preenchido nesta avaliação.</p>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-10 text-gray-400">
                            <p>Nenhuma avaliação de Goniometria encontrada.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
