"use client";
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Icon } from '@iconify/react';
import Image from 'next/image';
import logoRequiez from '@/app/assets/logo-requiez.png';

// --- Interfaces (idénticas a las del listado de mantenimiento) ---
interface ISparePart {
    name: string;
    quantity: number;
    notes: string;
}

interface IMaintenance {
    _id: string;
    maintenanceId?: string;
    product: { _id: string; code: string; name: string; category?: string };
    operator: string;
    date: string;
    type: 'Preventivo' | 'Correctivo';
    area: 'Costura' | 'Corte' | 'Montado' | 'Tapizado';
    reason: string;
    activities: string;
    checklist: string[];
    spareParts: ISparePart[];
    startTime: string;
    endTime: string;
    totalTime: string;
    finalState: 'Operando correctamente' | 'Operando con observaciones' | 'Fuera de servicio';
    signatureOperatorUrl?: string;
    signatureSupervisorUrl?: string;
    status: 'En Taller' | 'Completado';
    createdAt?: string;
}

const stateStyles: Record<string, string> = {
    'Operando correctamente': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Operando con observaciones': 'bg-amber-50 text-amber-700 border-amber-200',
    'Fuera de servicio': 'bg-red-50 text-red-700 border-red-200',
};
const stateIcons: Record<string, string> = {
    'Operando correctamente': 'solar:check-circle-bold',
    'Operando con observaciones': 'solar:danger-triangle-bold',
    'Fuera de servicio': 'solar:close-circle-bold',
};

const TABS = [
    { key: 'descripcion', label: 'Descripción del Trabajo', icon: 'solar:document-text-bold' },
    { key: 'refacciones', label: 'Refacciones', icon: 'solar:box-bold' },
    { key: 'tiempos', label: 'Tiempos', icon: 'solar:clock-circle-bold' },
    { key: 'firmas', label: 'Firmas', icon: 'solar:pen-2-bold' },
] as const;
type TabKey = typeof TABS[number]['key'];

// --- Pieza de apoyo: celda de la ficha de registro (record header) ---
const HeaderCell = ({ label, value }: { label: string; value?: string | number | null }) => (
    <div className="bg-white px-3.5 py-2.5">
        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block">{label}</span>
        <span className="text-[12.5px] font-semibold text-gray-800 block truncate mt-0.5">{value || '—'}</span>
    </div>
);

// --- Pieza de apoyo: estado vacío dentro de un panel ---
const EmptyState = ({ icon, text }: { icon: string; text: string }) => (
    <div className="flex flex-col items-center gap-2 py-10 text-gray-300">
        <Icon icon={icon} className="text-2xl" />
        <span className="text-xs italic">{text}</span>
    </div>
);

// --- Pieza de apoyo: bloque de métrica (tab Tiempos) ---
const MetricBox = ({ label, value, accent = false }: { label: string; value?: string; accent?: boolean }) => (
    <div className="border border-gray-200 rounded-sm px-4 py-3.5 bg-gray-50/60">
        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block mb-1">{label}</span>
        <span className={`font-mono font-bold block ${accent ? 'text-xl text-[#551856]' : 'text-base text-gray-800'}`}>
            {value || '—'}
        </span>
    </div>
);

export default function MaintenanceDetailPage() {
    const params = useParams();
    const router = useRouter();
    const id = params?.id as string;

    const [record, setRecord] = useState<IMaintenance | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState<TabKey>('descripcion');

    useEffect(() => {
        if (!id) return;

        const loadRecord = async () => {
            setLoading(true);
            setError('');
            try {
                // Intenta primero el endpoint de un solo registro
                let res = await fetch(`/api/maintenance/${id}`);
                if (res.ok) {
                    const data = await res.json();
                    setRecord(data?.data || data);
                    return;
                }

                // Respaldo: buscar el registro dentro del listado completo
                res = await fetch('/api/maintenance');
                if (res.ok) {
                    const data = await res.json();
                    const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
                    const found = list.find((m: IMaintenance) => m._id === id || m.maintenanceId === id);
                    if (found) {
                        setRecord(found);
                    } else {
                        setError('No se encontró el registro solicitado.');
                    }
                } else {
                    setError('No se pudo cargar la información del mantenimiento.');
                }
            } catch (err) {
                console.error(err);
                setError('Ocurrió un error al cargar el registro.');
            } finally {
                setLoading(false);
            }
        };

        loadRecord();
    }, [id]);

    // --- Estado: cargando ---
    if (loading) {
        return (
            <main className="min-h-screen bg-[#eef0f3] flex items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-gray-400 bg-white border border-gray-200 rounded-sm px-10 py-7">
                    <Icon icon="solar:refresh-bold" className="text-2xl animate-spin text-[#551856]" />
                    <span className="text-xs font-bold uppercase tracking-wide">Cargando registro...</span>
                </div>
            </main>
        );
    }

    // --- Estado: error / no encontrado ---
    if (error || !record) {
        return (
            <main className="min-h-screen bg-[#eef0f3] flex items-center justify-center px-4">
                <div className="bg-white border border-gray-200 rounded-sm p-8 max-w-sm w-full text-center">
                    <Icon icon="solar:document-broken-bold" className="text-4xl text-gray-300 mx-auto mb-3" />
                    <h1 className="text-base font-bold text-gray-700 mb-1">Registro no encontrado</h1>
                    <p className="text-xs text-gray-400 mb-6">
                        {error || 'El enlace ya no es válido o el registro fue eliminado.'}
                    </p>
                    <button
                        onClick={() => router.push('/')}
                        className="w-full py-2 bg-[#551856] text-white rounded-sm text-xs font-bold hover:bg-[#3f1140] transition-colors"
                    >
                        Ir al inicio
                    </button>
                </div>
            </main>
        );
    }

    const stateStyle = stateStyles[record.finalState] || 'bg-gray-50 text-gray-500 border-gray-200';
    const stateIcon = stateIcons[record.finalState] || 'solar:question-circle-bold';
    const formattedDate = record.date
        ? new Date(record.date.split('T')[0] + 'T00:00:00').toLocaleDateString('es-MX', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
          })
        : 'Sin fecha';

    return (
        <main className="min-h-screen bg-[#eef0f3] pb-10 print:bg-white print:pb-0">

            {/* Barra superior: logo + breadcrumb + acciones */}
            <div className="bg-white border-b border-gray-200 print:hidden">
                <div className="max-w-6xl mx-auto px-6 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Image src={logoRequiez} alt="Logo Requiez" width={92} height={26} className="object-contain" priority />
                        <div className="h-4 w-px bg-gray-200" />
                        <nav className="flex items-center gap-1.5 text-[12px] text-gray-400">
                            <span>Mantenimiento</span>
                            <Icon icon="solar:alt-arrow-right-linear" className="text-[10px]" />
                            <span className="font-mono font-semibold text-gray-600">{record.maintenanceId || record._id}</span>
                        </nav>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => router.back()}
                            className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 border border-gray-200 px-2.5 py-1.5 rounded-sm hover:bg-gray-50 transition-colors"
                        >
                            <Icon icon="solar:arrow-left-linear" className="text-sm" />
                            Volver
                        </button>
                    </div>
                </div>
            </div>

            {/* Ficha de registro (record header, estilo ERP) */}
            <div className="bg-white border-b border-gray-200">
                <div className="max-w-6xl mx-auto px-6 py-5 print:py-3">
                    <div className="flex items-start justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-sm bg-[#551856]/[0.08] flex items-center justify-center shrink-0">
                                <Icon icon="solar:settings-bold" className="text-lg text-[#551856]" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h1 className="text-base font-bold text-gray-800">Orden de Mantenimiento</h1>
                                    <span className="text-[10px] font-mono font-bold text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-sm">
                                        {record.maintenanceId || record._id}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-400 mt-0.5">
                                    {record.product?.code || 'S/C'} · {record.product?.name || 'Equipo sin nombre'}
                                </p>
                            </div>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-sm border ${stateStyle}`}>
                            <Icon icon={stateIcon} className="text-sm" />
                            {record.finalState || 'Sin evaluar'}
                        </span>
                    </div>

                    {/* Fila de metadatos, tipo ficha ERP */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6  bg-gray-100 rounded-sm mt-4 overflow-hidden">
                        <HeaderCell label="Fecha" value={formattedDate} />
                        <HeaderCell label="Operador" value={record.operator} />
                        <HeaderCell label="Área" value={record.area} />
                        <HeaderCell label="Tipo" value={record.type} />
                        <HeaderCell label="Equipo" value={record.product?.code || record.product?.name} />
                        <HeaderCell label="Duración Total" value={record.totalTime || '0 min'} />
                    </div>
                </div>

                {/* Pestañas de navegación */}
                <div className="max-w-6xl mx-auto px-6 print:hidden">
                    <div className="flex gap-1 border-t border-gray-100 overflow-x-auto">
                        {TABS.map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`flex items-center gap-1.5 text-[12px] font-bold px-3.5 py-2.5 border-b-2 whitespace-nowrap transition-colors ${
                                    activeTab === tab.key
                                        ? 'border-[#551856] text-[#551856]'
                                        : 'border-transparent text-gray-400 hover:text-gray-600'
                                }`}
                            >
                                <Icon icon={tab.icon} className="text-sm" />
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Contenido de las pestañas */}
            <div className="max-w-6xl mx-auto px-6 py-6 print:px-0 print:py-4 space-y-6 print:space-y-8">

                {/* Descripción del Trabajo */}
                <div className={`bg-white border border-gray-200 rounded-sm print:border-0 ${activeTab === 'descripcion' ? 'block' : 'hidden'} print:block`}>
                    <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex items-center gap-1.5 print:bg-transparent print:border-b-2 print:border-[#551856]">
                        <Icon icon="solar:document-text-bold" className="text-sm text-[#551856]" />
                        <h2 className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Descripción del Trabajo</h2>
                    </div>
                    <div className="p-5 space-y-5">
                        <div>
                            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Motivo / Falla Reportada</h3>
                            <p className="text-sm text-gray-800 leading-relaxed bg-gray-50 border border-gray-100 rounded-sm p-3">
                                {record.reason || '—'}
                            </p>
                        </div>
                        <div>
                            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Actividades Realizadas</h3>
                            <p className="text-sm text-gray-800 leading-relaxed bg-gray-50 border border-gray-100 rounded-sm p-3">
                                {record.activities || '—'}
                            </p>
                        </div>
                        <div>
                            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Puntos Verificados</h3>
                            {record.checklist && record.checklist.length > 0 ? (
                                <table className="w-full text-sm border border-gray-100 rounded-sm overflow-hidden">
                                    <tbody>
                                        {record.checklist.map((item, i) => (
                                            <tr key={i} className="border-b border-gray-100 last:border-0 odd:bg-white even:bg-gray-50/60">
                                                <td className="px-3 py-2 w-9 text-emerald-500">
                                                    <Icon icon="solar:check-circle-bold" className="text-base" />
                                                </td>
                                                <td className="px-3 py-2 text-gray-700">{item}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <EmptyState icon="solar:checklist-minimalistic-bold" text="Sin puntos registrados" />
                            )}
                        </div>
                    </div>
                </div>

                {/* Refacciones */}
                <div className={`bg-white border border-gray-200 rounded-sm print:border-0 ${activeTab === 'refacciones' ? 'block' : 'hidden'} print:block`}>
                    <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex items-center gap-1.5 print:bg-transparent print:border-b-2 print:border-[#551856]">
                        <Icon icon="solar:box-bold" className="text-sm text-[#551856]" />
                        <h2 className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Refacciones</h2>
                    </div>
                    {record.spareParts && record.spareParts.length > 0 ? (
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-gray-50/60 border-b border-gray-200 text-[10px] uppercase tracking-wider text-gray-400">
                                    <th className="text-left px-4 py-2.5 font-bold">Pieza</th>
                                    <th className="text-center px-4 py-2.5 font-bold w-28">Cantidad</th>
                                    <th className="text-left px-4 py-2.5 font-bold">Notas</th>
                                </tr>
                            </thead>
                            <tbody>
                                {record.spareParts.map((sp, i) => (
                                    <tr key={i} className="border-b border-gray-100 last:border-0 odd:bg-white even:bg-gray-50/40">
                                        <td className="px-4 py-2.5 font-semibold text-gray-800">{sp.name}</td>
                                        <td className="px-4 py-2.5 text-center font-mono font-bold text-[#551856]">×{sp.quantity}</td>
                                        <td className="px-4 py-2.5 text-gray-500">{sp.notes || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <EmptyState icon="solar:box-bold" text="Sin refacciones utilizadas" />
                    )}
                </div>

                {/* Tiempos */}
                <div className={`bg-white border border-gray-200 rounded-sm print:border-0 ${activeTab === 'tiempos' ? 'block' : 'hidden'} print:block`}>
                    <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex items-center gap-1.5 print:bg-transparent print:border-b-2 print:border-[#551856]">
                        <Icon icon="solar:clock-circle-bold" className="text-sm text-[#551856]" />
                        <h2 className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Tiempos</h2>
                    </div>
                    <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <MetricBox label="Hora de Inicio" value={record.startTime || '00:00'} />
                        <MetricBox label="Hora de Fin" value={record.endTime || '00:00'} />
                        <MetricBox label="Duración Total" value={record.totalTime || '0 min'} accent />
                    </div>
                </div>

                {/* Firmas */}
                <div className={`bg-white border border-gray-200 rounded-sm print:border-0 ${activeTab === 'firmas' ? 'block' : 'hidden'} print:block`}>
                    <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex items-center gap-1.5 print:bg-transparent print:border-b-2 print:border-[#551856]">
                        <Icon icon="solar:pen-2-bold" className="text-sm text-[#551856]" />
                        <h2 className="text-[11px] font-bold text-gray-600 uppercase tracking-wider">Firmas</h2>
                    </div>
                    <div className="p-5 grid grid-cols-2 gap-6">
                        <div className="border border-gray-200 rounded-sm p-4 flex flex-col items-center">
                            {record.signatureOperatorUrl ? (
                                <img src={record.signatureOperatorUrl} alt="Firma operador" className="h-14 object-contain mb-2" />
                            ) : (
                                <span className="h-14 flex items-center text-xs text-gray-300 italic">Sin firma</span>
                            )}
                            <div className="w-full border-t border-gray-200 pt-1.5 text-center">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Firma Operador</span>
                            </div>
                        </div>
                        <div className="border border-gray-200 rounded-sm p-4 flex flex-col items-center">
                            {record.signatureSupervisorUrl ? (
                                <img src={record.signatureSupervisorUrl} alt="Firma supervisor" className="h-14 object-contain mb-2" />
                            ) : (
                                <span className="h-14 flex items-center text-xs text-gray-300 italic">Sin firma</span>
                            )}
                            <div className="w-full border-t border-gray-200 pt-1.5 text-center">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Firma Supervisor</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Barra de estado inferior, tipo ERP */}
            <div className="max-w-6xl mx-auto px-6 print:hidden">
                <div className="border-t border-gray-200 pt-3 flex items-center justify-between text-[11px] text-gray-400">
                    <span>ID interno: <span className="font-mono text-gray-500">{record._id}</span></span>
                    {record.createdAt && (
                        <span>
                            Registrado el{' '}
                            {new Date(record.createdAt).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </span>
                    )}
                </div>
            </div>
        </main>
    );
}