"use client";
import { useState, useEffect, useRef, useMemo } from 'react';
import { Icon } from '@iconify/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';
import Image from 'next/image';

// Carga de la imagen del logo
import logoRequiez from '@/app/assets/logo-requiez.png';

// --- Interfaces ---
interface ISparePart {
    name: string;
    quantity: number;
    notes: string;
}

interface IProduct {
    _id: string;
    code: string;
    name: string;
    stock: number;
    category: string;
}

interface IOperator {
    _id: string;
    name: string;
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

// --- Componente Canvas de Firma Individual ---
interface SignaturePadProps {
    title: string;
    initialSignatureUrl?: string;
    onSaveSignature: (dataUrl: string) => void;
    onClearSignature: () => void;
}

const SignaturePadCard = ({ title, initialSignatureUrl, onSaveSignature, onClearSignature }: SignaturePadProps) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hasSignature, setHasSignature] = useState(false);
    const [isSaved, setIsSaved] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = canvas.parentElement?.clientWidth || 300;
        canvas.height = 120;
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";

        if (initialSignatureUrl) {
            const img = new window.Image();
            img.src = initialSignatureUrl;
            img.onload = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                setHasSignature(true);
                setIsSaved(true);
            };
        }
    }, [initialSignatureUrl]);

    const getPos = (e: any) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    };

    const startDrawing = (e: any) => {
        if (isSaved) return;
        setIsDrawing(true);
        const { x, y } = getPos(e);
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
            ctx.beginPath();
            ctx.moveTo(x, y);
        }
    };

    const draw = (e: any) => {
        if (!isDrawing || isSaved) return;
        e.preventDefault();
        const { x, y } = getPos(e);
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
            ctx.lineTo(x, y);
            ctx.stroke();
            setHasSignature(true);
        }
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        setHasSignature(false);
        setIsSaved(false);
        onClearSignature();
    };

    const confirmSignature = () => {
        const canvas = canvasRef.current;
        if (!canvas || !hasSignature) return;
        const dataUrl = canvas.toDataURL('image/png');
        setIsSaved(true);
        onSaveSignature(dataUrl);
    };

    return (
        <div className={`p-4 rounded-2xl border transition-all ${isSaved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-gray-50/80 border-gray-200'}`}>
            <div className="flex justify-between items-center mb-2">
                <span className="text-[11px] font-black uppercase text-gray-700 flex items-center gap-1.5">
                    <Icon icon={isSaved ? "solar:verified-check-bold" : "solar:pen-bold"} className={isSaved ? "text-emerald-500" : "text-gray-400"} />
                    {title}
                </span>
                {isSaved && (
                    <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full">
                        Firma Guardada
                    </span>
                )}
            </div>

            <div className="relative bg-white rounded-xl border border-gray-200 overflow-hidden shadow-inner">
                <canvas
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className={`w-full h-28 touch-none ${isSaved ? 'cursor-not-allowed opacity-80' : 'cursor-crosshair'}`}
                />
                {!hasSignature && !isSaved && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-gray-300 text-xs font-semibold">
                        Dibuje su firma aquí
                    </div>
                )}
            </div>

            <div className="flex gap-2 mt-3">
                <button
                    type="button"
                    onClick={clearCanvas}
                    className="flex-1 py-1.5 bg-white border border-gray-200 rounded-lg text-[10px] font-bold text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all flex items-center justify-center gap-1"
                >
                    <Icon icon="solar:trash-bin-trash-linear" /> Limpiar
                </button>
                <button
                    type="button"
                    onClick={confirmSignature}
                    disabled={!hasSignature || isSaved}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 ${isSaved
                        ? 'bg-emerald-600 text-white cursor-default'
                        : hasSignature
                            ? 'bg-blue-600 text-white hover:bg-black shadow-md'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        }`}
                >
                    <Icon icon={isSaved ? "solar:check-circle-bold" : "solar:diskette-bold"} />
                    {isSaved ? 'Confirmada' : 'Confirmar'}
                </button>
            </div>
        </div>
    );
};

const PrintSection = ({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) => (
    <section>
        <div className="flex items-center gap-1.5 mb-8 mt-3">
            <div className="w-4 h-4 rounded-[4px] bg-[#551856]/[0.1] flex items-center justify-center">
                <Icon icon={icon} className="text-[18px] text-[#551856]" />
            </div>
            <h2 className="text-[15px] font-medium text-[#551856] uppercase tracking-[0.14em]">{title}</h2>
        </div>
        {children}
    </section>
);

const PrintField = ({ label, value, mono = false }: { label: string; value?: string | number | null; mono?: boolean }) => (
    <div className="min-w-0">
        <span className="text-[12px] font-medium text-[#a1a1aa] uppercase tracking-[0.1em] block mb-0.5">{label}</span>
        <span className={`text-[12px] text-[#18181b] block truncate ${mono ? 'font-mono font-semibold' : 'font-medium'}`}>
            {value || '—'}
        </span>
    </div>
);

const PrintSignatureLine = ({ label, url }: { label: string; url?: string }) => (
    <div className="flex flex-col items-center">
        <div className="h-20 w-20 flex items-end justify-center mb-1.5">
            {url ? (
                <img src={url} alt={label} className="h-20 object-contain" />
            ) : (
                <span className="text-[10px] text-[#d4d4d8] italic">Sin firma</span>
            )}
        </div>
        <div className="w-52 border-t border-[#d4d4d8] pt-1.5 text-center">
            <span className="text-[9px] font-bold text-[#71717a] uppercase tracking-[0.14em] flex items-center justify-center gap-1">
                <Icon icon="solar:pen-2-bold" className="text-[10px] text-[#a1a1aa]" />
                {label}
            </span>
        </div>
    </div>
);

export default function MantenimientoPage() {
    const router = useRouter();
    const [initials, setInitials] = useState("...");
    const [menuOpen, setMenuOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [selectedPrintRecord, setSelectedPrintRecord] = useState<IMaintenance | null>(null);

    const [maintenanceList, setMaintenanceList] = useState<IMaintenance[]>([]);
    const [products, setProducts] = useState<IProduct[]>([]);
    const [operators, setOperators] = useState<IOperator[]>([]);

    const [productSearch, setProductSearch] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<IProduct | null>(null);

    // --- ESTADOS DE BÚSQUEDA Y PAGINACIÓN PARA LA TABLA DE HISTORIAL ---
    const [tableSearch, setTableSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(15);

    const [operator, setOperator] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [type, setType] = useState<'Preventivo' | 'Correctivo'>('Preventivo');
    const [area, setArea] = useState<'Costura' | 'Corte' | 'Montado' | 'Tapizado'>('Costura');
    const [reason, setReason] = useState('');
    const [activities, setActivities] = useState('');

    const [checklistItems] = useState([
        "Limpieza general",
        "Lubricación",
        "Ajuste de pieza",
        "Revisión eléctrica",
        "Revisión mecánica",
        "Cambio de refacciones",
        "Prueba de funcionamiento"
    ]);
    const [checklist, setChecklist] = useState<string[]>([]);

    const [spareParts, setSpareParts] = useState<ISparePart[]>([]);
    const [partName, setPartName] = useState('');
    const [partQty, setPartQty] = useState('1');
    const [partNotes, setPartNotes] = useState('');

    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');

    const [finalState, setFinalState] = useState<'Operando correctamente' | 'Operando con observaciones' | 'Fuera de servicio'>('Operando correctamente');
    const [signatureOperatorUrl, setSignatureOperatorUrl] = useState('');
    const [signatureSupervisorUrl, setSignatureSupervisorUrl] = useState('');

    const [sigResetKey, setSigResetKey] = useState(0);

    const fetchMaintenance = async () => {
        try {
            const res = await fetch('/api/maintenance');
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
                setMaintenanceList(list);
            } else {
                setMaintenanceList([]);
            }
        } catch (err) {
            console.error(err);
            setMaintenanceList([]);
        }
    };

    const fetchTools = async () => {
        try {
            const res = await fetch('/api/products');
            if (res.ok) {
                const data = await res.json();
                const filtered = data.filter((p: IProduct) =>
                    p.category === 'Herramienta' || p.category === 'Equipo'
                );
                setProducts(filtered);
            }
        } catch (err) { console.error(err); }
    };

    const fetchOperators = async () => {
        try {
            const res = await fetch('/api/operators');
            if (res.ok) {
                const data = await res.json();
                setOperators(data);
            }
        } catch (err) { console.error("Error al cargar operadores:", err); }
    };

    useEffect(() => {
        fetchMaintenance();
        fetchTools();
        fetchOperators();
        const userData = localStorage.getItem("user");
        if (userData) {
            try {
                const user = JSON.parse(userData);
                const nameInitials = user.name?.split(" ").map((n: any) => n[0]).join("").toUpperCase().substring(0, 3);
                setInitials(nameInitials || "ADM");
            } catch (e) { setInitials("ADM"); }
        }
    }, []);

    // --- LÓGICA DE FILTRADO Y PAGINACIÓN DEL HISTORIAL ---
    const filteredMaintenanceList = useMemo(() => {
        return maintenanceList.filter(m => {
            const query = tableSearch.toLowerCase();
            const idMatch = (m.maintenanceId || '').toLowerCase().includes(query);
            const codeMatch = (m.product?.code || '').toLowerCase().includes(query);
            const nameMatch = (m.product?.name || '').toLowerCase().includes(query);
            const operatorMatch = (m.operator || '').toLowerCase().includes(query);
            const reasonMatch = (m.reason || '').toLowerCase().includes(query);
            return idMatch || codeMatch || nameMatch || operatorMatch || reasonMatch;
        });
    }, [maintenanceList, tableSearch]);

    useEffect(() => {
        setCurrentPage(1);
    }, [tableSearch, rowsPerPage]);

    const totalPages = Math.ceil(filteredMaintenanceList.length / rowsPerPage);
    const currentMaintenanceItems = filteredMaintenanceList.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    const resetForm = () => {
        setEditingId(null);
        setSelectedProduct(null);
        setProductSearch('');
        setOperator('');
        setDate(new Date().toISOString().split('T')[0]);
        setType('Preventivo');
        setArea('Costura');
        setReason('');
        setActivities('');
        setChecklist([]);
        setSpareParts([]);
        setStartTime('');
        setEndTime('');
        setFinalState('Operando correctamente');
        setSignatureOperatorUrl('');
        setSignatureSupervisorUrl('');
        setSigResetKey(prev => prev + 1);
    };

    const handleEdit = (record: IMaintenance) => {
        setEditingId(record._id);

        if (record.product) {
            setSelectedProduct({
                _id: record.product._id,
                code: record.product.code,
                name: record.product.name,
                stock: 0,
                category: record.product.category || 'Herramienta'
            });
            setProductSearch(`${record.product.code} - ${record.product.name}`);
        } else {
            setSelectedProduct(null);
            setProductSearch('');
        }

        setOperator(record.operator || '');
        setDate(record.date ? new Date(record.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
        setType(record.type || 'Preventivo');
        setArea(record.area || 'Costura');
        setReason(record.reason || '');
        setActivities(record.activities || '');
        setChecklist(record.checklist || []);
        setSpareParts(record.spareParts || []);
        setStartTime(record.startTime || '');
        setEndTime(record.endTime || '');
        setFinalState(record.finalState || 'Operando correctamente');

        setSignatureOperatorUrl(record.signatureOperatorUrl || '');
        setSignatureSupervisorUrl(record.signatureSupervisorUrl || '');

        setSigResetKey(prev => prev + 1);

        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const sanitizeFilename = (str: string) =>
        str
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[\/\\:*?"<>|]/g, '')
            .replace(/\s+/g, '_')
            .trim();

    const buildPrintFilename = (record: IMaintenance) => {
        const id = record.maintenanceId || 'MNT-0000';
        const equipo = record.product?.code || record.product?.name || 'Equipo';
        return sanitizeFilename(`${id}_${equipo}`);
    };

    const printWithFilename = (filename: string) => {
        const originalTitle = document.title;
        document.title = filename;

        const restoreTitle = () => {
            document.title = originalTitle;
            window.removeEventListener('afterprint', restoreTitle);
        };
        window.addEventListener('afterprint', restoreTitle);

        window.print();
    };

    const handlePrintSingle = (record: IMaintenance) => {
        setSelectedPrintRecord(record);
        setTimeout(() => {
            printWithFilename(buildPrintFilename(record));
        }, 150);
    };

    const handlePrintAll = () => {
        setSelectedPrintRecord(null);
        const fecha = new Date().toISOString().split('T')[0];
        setTimeout(() => {
            printWithFilename(`Reporte_Mantenimientos_${fecha}`);
        }, 150);
    };

    const handleChecklistToggle = (item: string) => {
        setChecklist(prev =>
            prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
        );
    };

    const handleAddSparePart = () => {
        if (!partName.trim()) return alert("Ingresa el nombre del repuesto");
        setSpareParts(prev => [...prev, { name: partName, quantity: Number(partQty) || 1, notes: partNotes }]);
        setPartName('');
        setPartQty('1');
        setPartNotes('');
    };

    const handleRemoveSparePart = (index: number) => {
        setSpareParts(prev => prev.filter((_, i) => i !== index));
    };

    const calculateTotalTime = () => {
        if (!startTime || !endTime) return "0 hrs";
        const [h1, m1] = startTime.split(':').map(Number);
        const [h2, m2] = endTime.split(':').map(Number);
        let diffMinutes = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diffMinutes < 0) diffMinutes += 24 * 60;
        const hours = Math.floor(diffMinutes / 60);
        const mins = diffMinutes % 60;
        return `${hours}h ${mins}m`;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedProduct) return alert("Selecciona una herramienta/equipo válido de la lista.");
        if (!operator) return alert("Selecciona el operador / técnico.");
        if (!startTime || !endTime) return alert("Ingresa las horas de inicio y fin.");
        if (!signatureOperatorUrl || !signatureSupervisorUrl) {
            return alert("Por favor confirma ambas firmas (Operador y Supervisor) antes de guardar.");
        }

        setLoading(true);

        const payload = {
            ...(editingId && { _id: editingId }),
            productId: selectedProduct._id,
            operator,
            date,
            type,
            area,
            reason,
            activities,
            checklist,
            spareParts,
            startTime,
            endTime,
            totalTime: calculateTotalTime(),
            finalState,
            signatureOperatorUrl,
            signatureSupervisorUrl
        };

        try {
            const res = await fetch('/api/maintenance', {
                method: editingId ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                alert(editingId ? "Reporte actualizado con éxito." : "Reporte guardado con éxito.");
                resetForm();
                fetchMaintenance();
            } else {
                const err = await res.json();
                alert(err.error || "Error al procesar el mantenimiento");
            }
        } catch (err) {
            alert("Error de red al intentar guardar.");
        } finally {
            setLoading(false);
        }
    };

    const exportToExcel = () => {
        if (filteredMaintenanceList.length === 0) return alert("No hay registros para exportar");

        const dataToExport = filteredMaintenanceList.map(m => ({
            "ID Mantenimiento": m.maintenanceId || 'N/A',
            "Fecha": m.date ? new Date(m.date).toLocaleDateString('es-MX', { timeZone: 'UTC' }) : 'N/A',
            "Código Equipo": m.product?.code || 'N/A',
            "Equipo/Herramienta": m.product?.name || '---',
            "Técnico/Operador": m.operator || 'Sin Asignar',
            "Tipo": m.type,
            "Área": m.area,
            "Motivo/Falla": m.reason,
            "Actividades Realizadas": m.activities,
            "Checklist": m.checklist ? m.checklist.join(', ') : 'Ninguno',
            "Refacciones": m.spareParts ? m.spareParts.map(p => `${p.name} (x${p.quantity})`).join('; ') : 'Ninguna',
            "Hora Inicio": m.startTime,
            "Hora Fin": m.endTime,
            "Tiempo Total": m.totalTime,
            "Estado Final": m.finalState,
            "Firma Operador": m.signatureOperatorUrl ? 'Firmado' : 'Pendiente',
            "Firma Supervisor": m.signatureSupervisorUrl ? 'Firmado' : 'Pendiente'
        }));

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Mantenimiento");
        XLSX.writeFile(workbook, `Reporte_Mantenimiento_${new Date().toLocaleDateString()}.xlsx`);
    };

    const handleLogout = () => {
        localStorage.removeItem("user");
        router.push("/");
    };

    const filteredProducts = products.filter(p =>
        p.code.toLowerCase().includes(productSearch.toLowerCase()) ||
        p.name.toLowerCase().includes(productSearch.toLowerCase())
    );

    const PrintSheet = ({ record }: { record: IMaintenance }) => {
        const stateStyles: Record<string, string> = {
            'Operando correctamente': 'bg-emerald-50 text-emerald-700 border-emerald-200',
            'Operando con observaciones': 'bg-amber-50 text-amber-700 border-amber-200',
            'Fuera de servicio': 'bg-red-50 text-red-700 border-red-200',
        };
        const stateStyle = stateStyles[record.finalState] || 'bg-gray-50 text-gray-500 border-gray-200';
        const stateIcons: Record<string, string> = {
            'Operando correctamente': 'solar:check-circle-bold',
            'Operando con observaciones': 'solar:danger-triangle-bold',
            'Fuera de servicio': 'solar:close-circle-bold',
        };
        const stateIcon = stateIcons[record.finalState] || 'solar:question-circle-bold';
        const typeStyle = record.type === 'Preventivo'
            ? 'bg-[#551856]/[0.08] text-[#551856] border-[#551856]/20'
            : 'bg-amber-50 text-amber-700 border-amber-200';
        const typeIcon = record.type === 'Preventivo' ? 'solar:shield-check-bold' : 'solar:wrench-bold';

        return (
            <div className='print-page bg-white font-sans text-[#18181b] flex flex-col p-10 h-[100vh] box-border overflow-hidden'>
                <header className='flex items-start justify-between pb-4 border-b-2 border-[#551856] shrink-0'>
                    <div className='flex items-center gap-5'>
                        <Image src={logoRequiez} alt='Logo Requiez' width={200} className='object-contain' priority />
                        <div className='pl-5 border-l border-[#e4e4e7]'>
                            <h1 className='text-lg font-black tracking-tight text-[#18181b] leading-none flex items-center gap-2'>
                                Orden de Mantenimiento
                            </h1>
                            <div className='flex items-center gap-2.5 mt-1.5'>
                                <span className='text-[11px] font-mono font-bold text-[#551856] tracking-wide'>{record.maintenanceId || 'MNT-0000'}</span>
                                <span className='text-[10px] text-[#d4d4d8]'>•</span>
                                <span className='text-[11px] font-medium text-[#71717a]'>
                                    {record.date ? new Date(record.date.split('T')[0] + 'T00:00:00').toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }) : 'dd/mm/aaaa'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className='flex items-center gap-4'>
                        <div className='text-right'>
                            <span className='text-[9px] font-bold text-[#a1a1aa] uppercase tracking-[0.15em] block mb-1'>Estado Final</span>
                            <span className={`text-[11px] font-bold px-3 py-1 rounded-full border inline-flex items-center gap-1.5 ${stateStyle}`}>
                                <Icon icon={stateIcon} className='text-[12px]' />
                                {record.finalState || 'Sin evaluar'}
                            </span>
                        </div>
                        <Link
                            href={`/admin/mantenimiento/${record._id}`}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='flex flex-col items-center justify-center gap-1 bg-[#551856] text-white rounded-xl px-4 py-2.5 min-w-[140px] hover:opacity-90 transition-opacity'
                        >
                            <div className='flex items-center gap-1.5'>
                                <Icon icon='solar:link-round-angle-bold' className='text-sm' />
                                <span className='text-[10px] font-black uppercase tracking-wide'>Ver Registro Digital</span>
                            </div>
                            <span className='text-[8px] font-mono text-white/60'>{record.maintenanceId || 'MNT-0000'}</span>
                        </Link>
                    </div>
                </header>

                <div className='grid grid-cols-[1.6fr_1fr] gap-9 flex-1 pt-5 min-h-0'>
                    <div className='flex flex-col gap-5 min-w-0'>
                        <PrintSection title='Datos Generales' icon='solar:user-id-bold'>
                            <div className='grid grid-cols-4 gap-4 mb-8'>
                                <PrintField label='Operador' value={record.operator} />
                                <PrintField label='Área' value={record.area} />
                                <PrintField label='Equipo' value={record.product?.code || record.product?.name} />
                                <div className='min-w-0'>
                                    <span className='text-[9px] font-bold text-[#a1a1aa] uppercase tracking-[0.1em] block mb-0.5'>Tipo</span>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${typeStyle}`}>
                                        <Icon icon={typeIcon} className='text-[11px]' />
                                        {record.type || 'Tipo'}
                                    </span>
                                </div>
                            </div>
                        </PrintSection>

                        <PrintSection title='Descripción del Trabajo' icon='solar:document-text-bold'>
                            <div className='grid grid-cols-2 gap-6 mb-8'>
                                <div className='min-w-0'>
                                    <span className='text-[12px] font-medium text-[#a1a1aa] uppercase tracking-[0.1em] block mb-1'>Motivo / Falla Reportada</span>
                                    <p className='text-[12px] font-medium text-[#18181b] leading-snug'>{record.reason || '—'}</p>
                                </div>
                                <div className='min-w-0'>
                                    <span className='text-[9px] font-bold text-[#a1a1aa] uppercase tracking-[0.1em] block mb-1'>Actividades Realizadas</span>
                                    <p className='text-[12px] font-medium text-[#18181b] leading-snug'>{record.activities || '—'}</p>
                                </div>
                            </div>
                        </PrintSection>

                        <PrintSection title='Puntos Verificados' icon='solar:checklist-minimalistic-bold'>
                            {record.checklist && record.checklist.length > 0 ? (
                                <div className='flex flex-wrap gap-1.5 pt-5'>
                                    {record.checklist.map((item, i) => (
                                        <span key={i} className='flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-semibold px-2 py-1 rounded-md border border-emerald-100'>
                                            <span className='w-1 h-1 rounded-full bg-emerald-500 shrink-0' />
                                            {item}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <span className='text-[11px] text-[#a1a1aa] italic'>Sin puntos registrados</span>
                            )}
                        </PrintSection>
                    </div>

                    <div className='flex flex-col gap-5 min-w-0 border-l border-[#e4e4e7] pl-9'>
                        <PrintSection title='Tiempos' icon='solar:clock-circle-bold'>
                            <div className='grid grid-cols-2 gap-4'>
                                <PrintField label='Inicio' value={record.startTime || '00:00'} mono />
                                <PrintField label='Fin' value={record.endTime || '00:00'} mono />
                            </div>
                            <div className='mt-3 pt-3 border-t border-dashed border-[#e4e4e7] mt-8'>
                                <span className='text-[9px] font-bold text-[#a1a1aa] uppercase tracking-[0.1em] block mb-0.5'>Duración Total</span>
                                <span className='text-lg font-black text-[#551856] font-mono'>{record.totalTime || '0 min'}</span>
                            </div>
                        </PrintSection>

                        <PrintSection title='Refacciones' icon='solar:box-bold'>
                            {record.spareParts && record.spareParts.length > 0 ? (
                                <div className='flex flex-col gap-2 mt-8'>
                                    {record.spareParts.map((sp, i) => (
                                        <div key={i} className='flex items-start justify-between gap-2 text-[11px] pb-2 border-b border-[#f4f4f5] last:border-0 last:pb-0'>
                                            <div className='min-w-0'>
                                                <span className='font-semibold text-[#18181b] block truncate'>{sp.name}</span>
                                                {sp.notes && <span className='text-[10px] text-[#a1a1aa] block truncate'>{sp.notes}</span>}
                                            </div>
                                            <span className='font-mono font-bold text-[#551856] bg-[#551856]/[0.08] px-1.5 rounded shrink-0'>×{sp.quantity}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <span className='text-[11px] text-[#a1a1aa] italic'>Sin refacciones utilizadas</span>
                            )}
                        </PrintSection>
                    </div>
                </div>

                <footer className='grid grid-cols-2 gap-24 pt-6 mt-2 border-t border-[#e4e4e7] shrink-0'>
                    <PrintSignatureLine label='Firma Operador' url={record.signatureOperatorUrl} />
                    <PrintSignatureLine label='Firma Supervisor' url={record.signatureSupervisorUrl} />
                </footer>
            </div>
        );
    };

    return (
        <main className="min-h-screen bg-[#f4f7fa] pb-20" onClick={() => setMenuOpen(false)}>
            <style jsx global>{`
                @page {
                    size: A4 landscape;
                    margin: 0mm;
                }
                @media print {
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        background: #ffffff !important;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                        height: 100% !important;
                        overflow: hidden !important;
                    }
                    body * {
                        visibility: hidden;
                    }
                    #print-section, #print-section * {
                        visibility: visible;
                    }
                    #print-section {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100vw;
                    }
                    .print-page {
                        width: 100vw !important;
                        height: 100vh !important;
                        max-height: 100vh !important;
                        page-break-after: always;
                        break-after: page;
                        page-break-inside: avoid;
                        break-inside: avoid;
                        box-sizing: border-box !important;
                        overflow: hidden !important;
                    }
                }
            `}</style>

            <header className="flex justify-between items-center mb-8 p-4 bg-white/80 backdrop-blur-md border-b border-white shadow-sm sticky top-0 z-50">
                <div className="flex items-center gap-4">
                    <div className="hidden md:flex items-center gap-2">
                        <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Taller de Equipos</span>
                    </div>

                    <div className="text-sm text-gray-400 flex items-center gap-2 px-2 border-r border-gray-100 pr-4">
                        <Link href="/admin" className="hover:text-blue-600 transition-colors font-medium">Inicio</Link>
                        <Icon icon="solar:alt-arrow-right-linear" className="text-[10px]" />
                        <span className="text-blue-600 font-bold">Mantenimiento</span>
                    </div>
                </div>

                <div className="relative">
                    <button
                        onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                        className="w-10 h-10 bg-[#0095ff] rounded-full flex items-center justify-center text-white font-bold text-xs shadow-lg uppercase hover:scale-105 active:scale-95 transition-all border-2 border-white"
                    >
                        {initials}
                    </button>

                    {menuOpen && (
                        <div className="absolute right-0 mt-3 w-48 bg-white rounded-xl shadow-2xl border border-gray-100 py-2 z-50 animate-in fade-in zoom-in duration-200">
                            <div className="px-4 py-2 border-b border-gray-50 mb-1">
                                <p className="text-[10px] font-bold text-gray-400 uppercase">Administrador</p>
                            </div>
                            <button
                                onClick={handleLogout}
                                className="w-full px-4 py-3 text-left text-sm text-red-500 hover:bg-red-50 flex items-center gap-3 font-semibold transition-colors"
                            >
                                <Icon icon="solar:logout-3-bold" className="text-xl" />
                                <span>Cerrar sesión</span>
                            </button>
                        </div>
                    )}
                </div>
            </header>

            <div className="px-4 lg:px-8 max-w-[1920px] mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* --- FORMULARIO --- */}
                    <div className="lg:col-span-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        {/* (Formulario idéntico al original...) */}
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                            <div className="flex items-center gap-3">
                                <div className={`p-3 rounded-xl ${editingId ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                                    <Icon icon={editingId ? "solar:pen-new-square-bold" : "solar:clipboard-add-bold"} className="text-2xl" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-gray-800 uppercase tracking-tight">
                                        {editingId ? 'Editar Reporte' : 'Reporte Mantenimiento'}
                                    </h2>
                                    <p className="text-[11px] font-semibold text-gray-400">
                                        {editingId ? 'Modificando registro actual' : 'Captura de datos'}
                                    </p>
                                </div>
                            </div>
                            {editingId && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="px-3 py-1.5 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-lg text-xs font-bold transition-all"
                                >
                                    Cancelar
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-4">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:info-circle-bold" /> 1. Datos Generales
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="relative">
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Equipo / Herramienta</label>
                                        <input
                                            type="text"
                                            value={productSearch}
                                            onChange={(e) => {
                                                setProductSearch(e.target.value);
                                                setSelectedProduct(null);
                                            }}
                                            placeholder="Buscar código o nombre..."
                                            className="w-full border-b border-gray-200 text-gray-700 py-2 text-sm outline-none focus:border-blue-500 bg-transparent"
                                            required
                                        />
                                        {productSearch && !selectedProduct && (
                                            <div className="absolute left-0 right-0 top-full bg-white border border-gray-100 shadow-xl rounded-xl mt-1 max-h-40 overflow-y-auto z-20 divide-y divide-gray-50">
                                                {filteredProducts.map(p => (
                                                    <div
                                                        key={p._id}
                                                        onClick={() => {
                                                            setSelectedProduct(p);
                                                            setProductSearch(`${p.code} - ${p.name}`);
                                                        }}
                                                        className="p-3 hover:bg-blue-50 cursor-pointer text-xs transition-colors"
                                                    >
                                                        <span className="font-bold text-gray-800">{p.code}</span> - <span className="text-gray-600">{p.name}</span>
                                                    </div>
                                                ))}
                                                {filteredProducts.length === 0 && (
                                                    <div className="p-3 text-xs text-gray-400 italic">Sin coincidencias</div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div>
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Técnico / Operador</label>
                                        <select
                                            value={operator}
                                            onChange={(e) => setOperator(e.target.value)}
                                            className="w-full border-b border-gray-200 text-gray-700 py-2 text-sm outline-none focus:border-blue-500 bg-transparent cursor-pointer"
                                            required
                                        >
                                            <option value="">Seleccionar operador...</option>
                                            {operators.map(op => (
                                                <option key={op._id} value={op.name}>{op.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Fecha</label>
                                        <input
                                            type="date"
                                            value={date}
                                            onChange={(e) => setDate(e.target.value)}
                                            className="w-full border-b border-gray-200 text-gray-700 py-2 text-sm outline-none focus:border-blue-500 bg-transparent"
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Tipo Mantenimiento</label>
                                        <select
                                            value={type}
                                            onChange={(e) => setType(e.target.value as any)}
                                            className="w-full border-b border-gray-200 text-gray-700 py-2 text-sm outline-none focus:border-blue-500 bg-transparent cursor-pointer font-bold text-blue-600"
                                        >
                                            <option value="Preventivo">Preventivo</option>
                                            <option value="Correctivo">Correctivo</option>
                                        </select>
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Área / Sección</label>
                                        <select
                                            value={area}
                                            onChange={(e) => setArea(e.target.value as any)}
                                            className="w-full border-b border-gray-200 text-gray-700 py-2 text-sm outline-none focus:border-blue-500 bg-transparent cursor-pointer"
                                        >
                                            <option value="Costura">Costura</option>
                                            <option value="Corte">Corte</option>
                                            <option value="Montado">Montado</option>
                                            <option value="Tapizado">Tapizado</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            <div className="space-y-4">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:document-text-bold" /> 2. Descripción del Trabajo
                                </h3>

                                <div>
                                    <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Motivo o Falla Reportada</label>
                                    <textarea
                                        value={reason}
                                        onChange={(e) => setReason(e.target.value)}
                                        className="w-full border border-gray-100 text-gray-800 bg-gray-50 rounded-xl p-3 text-sm outline-none focus:border-blue-300 h-20 resize-none"
                                        placeholder="Descripción breve del fallo..."
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Actividades Realizadas</label>
                                    <textarea
                                        value={activities}
                                        onChange={(e) => setActivities(e.target.value)}
                                        className="w-full border border-gray-100 text-gray-800 bg-gray-50 rounded-xl p-3 text-sm outline-none focus:border-blue-300 h-20 resize-none"
                                        placeholder="Detalle de reparación..."
                                        required
                                    />
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            <div className="space-y-3">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:check-square-bold" /> 3. Puntos Verificados
                                </h3>

                                <div className="flex flex-wrap gap-2 bg-gray-50/80 p-4 rounded-xl border border-gray-100">
                                    {checklistItems.map((item, idx) => {
                                        const isSelected = checklist.includes(item);
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => handleChecklistToggle(item)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 border active:scale-95 ${isSelected
                                                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-100'
                                                    : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600'
                                                    }`}
                                            >
                                                <Icon
                                                    icon={isSelected ? "solar:check-circle-bold" : "solar:add-circle-linear"}
                                                    className={`text-sm ${isSelected ? 'text-white' : 'text-gray-400'}`}
                                                />
                                                {item}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            <div className="space-y-3">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:box-bold" /> 4. Refacciones
                                </h3>

                                <div className="grid grid-cols-12 gap-2">
                                    <input
                                        type="text"
                                        placeholder="Pieza"
                                        value={partName}
                                        onChange={(e) => setPartName(e.target.value)}
                                        className="col-span-5 border-b border-gray-200 text-gray-600 placeholder:text-gray-400 py-1 text-xs outline-none focus:border-blue-500"
                                    />
                                    <input
                                        type="number"
                                        placeholder="Cant."
                                        value={partQty}
                                        onChange={(e) => setPartQty(e.target.value)}
                                        min="1"
                                        className="col-span-2 border-b border-gray-200 text-gray-600 placeholder:text-gray-400 py-1 text-xs outline-none focus:border-blue-500 text-center"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Notas"
                                        value={partNotes}
                                        onChange={(e) => setPartNotes(e.target.value)}
                                        className="col-span-3 border-b border-gray-200 text-gray-600 placeholder:text-gray-400 py-1 text-xs outline-none focus:border-blue-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleAddSparePart}
                                        className="col-span-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-black transition-colors py-1 flex items-center justify-center gap-1"
                                    >
                                        <Icon icon="solar:add-circle-bold" /> Add
                                    </button>
                                </div>

                                {spareParts.length > 0 && (
                                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 space-y-2">
                                        {spareParts.map((sp, i) => (
                                            <div key={i} className="flex justify-between items-center text-xs bg-white p-2 rounded-lg border border-gray-100 shadow-sm">
                                                <div>
                                                    <span className="font-bold text-gray-800">{sp.name}</span>
                                                    <span className="text-blue-600 font-bold ml-2">x{sp.quantity}</span>
                                                    {sp.notes && <span className="text-gray-400 text-[10px] block">{sp.notes}</span>}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveSparePart(i)}
                                                    className="text-red-400 hover:text-red-600 p-1"
                                                >
                                                    <Icon icon="solar:trash-bin-trash-bold" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <hr className="border-gray-100" />

                            <div className="space-y-3">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:clock-circle-bold" /> 5. Tiempos
                                </h3>

                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <div>
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Hora Inicio</label>
                                        <input
                                            type="time"
                                            value={startTime}
                                            onChange={(e) => setStartTime(e.target.value)}
                                            className="w-full border-b border-gray-200 text-gray-600 py-1 text-xs outline-none focus:border-blue-500 font-bold"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Hora Fin</label>
                                        <input
                                            type="time"
                                            value={endTime}
                                            onChange={(e) => setEndTime(e.target.value)}
                                            className="w-full border-b border-gray-200 text-gray-600 py-1 text-xs outline-none focus:border-blue-500 font-bold"
                                            required
                                        />
                                    </div>
                                    <div className="bg-blue-50 p-2 rounded-xl text-center">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase block">Total</span>
                                        <span className="text-xs font-black text-blue-600">{calculateTotalTime()}</span>
                                    </div>
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            <div className="space-y-4">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:verified-check-bold" /> 6. Estado Final y Firmas
                                </h3>

                                <div>
                                    <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Estado Final del Equipo</label>
                                    <select
                                        value={finalState}
                                        onChange={(e) => setFinalState(e.target.value as any)}
                                        className="w-full border-b border-gray-200 text-gray-700 py-2 text-xs font-bold outline-none focus:border-blue-500 bg-transparent cursor-pointer"
                                    >
                                        <option value="Operando correctamente">Operando correctamente</option>
                                        <option value="Operando con observaciones">Operando con observaciones</option>
                                        <option value="Fuera de servicio">Fuera de servicio</option>
                                    </select>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                                    <SignaturePadCard
                                        key={`op-${sigResetKey}`}
                                        title="Firma del Operador"
                                        initialSignatureUrl={signatureOperatorUrl}
                                        onSaveSignature={(dataUrl) => setSignatureOperatorUrl(dataUrl)}
                                        onClearSignature={() => setSignatureOperatorUrl('')}
                                    />
                                    <SignaturePadCard
                                        key={`sup-${sigResetKey}`}
                                        title="Firma del Supervisor"
                                        initialSignatureUrl={signatureSupervisorUrl}
                                        onSaveSignature={(dataUrl) => setSignatureSupervisorUrl(dataUrl)}
                                        onClearSignature={() => setSignatureSupervisorUrl('')}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className={`w-full text-white py-4 rounded-xl font-bold flex justify-center items-center gap-2 transition-all shadow-lg active:scale-95 disabled:bg-gray-300 uppercase text-xs tracking-widest ${editingId ? 'bg-amber-600 hover:bg-black' : 'bg-slate-900 hover:bg-blue-600'
                                    }`}
                            >
                                <Icon icon={editingId ? "solar:pen-bold" : "solar:diskette-bold"} className="text-lg" />
                                {loading ? 'Procesando...' : editingId ? 'Actualizar Reporte' : 'Guardar Reporte'}
                            </button>
                        </form>
                    </div>

                    {/* --- HISTORIAL DE REPORTES CON BÚSQUEDA Y PAGINACIÓN --- */}
                    <div className="lg:col-span-8 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
                        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 pb-4 border-b border-gray-100 gap-4">
                            <div>
                                <h2 className="text-lg font-black text-gray-800 uppercase tracking-tight">Historial de Reportes</h2>
                                <p className="text-[11px] font-semibold text-gray-400">
                                    Mostrando {filteredMaintenanceList.length} de {maintenanceList.length} registros filtrados
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                                {/* Input de Búsqueda */}
                                <div className="relative w-full sm:w-64">
                                    <Icon icon="solar:magnifer-linear" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
                                    <input
                                        type="text"
                                        placeholder="Buscar por ID, código, equipo..."
                                        value={tableSearch}
                                        onChange={(e) => setTableSearch(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-gray-700"
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={handlePrintAll}
                                        className="bg-blue-50 text-blue-600 px-3 py-2 rounded-xl border border-blue-100 hover:bg-blue-600 hover:text-white transition-all font-bold text-[10px] uppercase tracking-widest flex items-center gap-1.5 shadow-sm"
                                    >
                                        <Icon icon="solar:printer-bold" className="text-base" />
                                        PDF
                                    </button>
                                    <button
                                        onClick={exportToExcel}
                                        className="bg-green-50 text-green-600 px-3 py-2 rounded-xl border border-green-100 hover:bg-green-600 hover:text-white transition-all font-bold text-[10px] uppercase tracking-widest flex items-center gap-1.5 shadow-sm"
                                    >
                                        <Icon icon="solar:file-download-bold" className="text-base" />
                                        Excel
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Controles superiores de Paginación y Selector de filas */}
                        <div className="flex justify-between items-center mb-4 text-xs text-gray-600">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-gray-400 uppercase">Registros por página:</span>
                                <select
                                    value={rowsPerPage}
                                    onChange={(e) => setRowsPerPage(Number(e.target.value))}
                                    className="border border-gray-200 rounded-lg px-2 py-1 bg-white font-bold text-xs outline-none cursor-pointer"
                                >
                                    <option value={5}>5</option>
                                    <option value={15}>15</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                </select>
                            </div>

                            <div className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-1 border border-gray-200">
                                <button
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-30 transition-opacity"
                                >
                                    <Icon icon="solar:alt-arrow-left-bold" className="text-lg" />
                                </button>
                                <span className="text-[11px] font-black text-gray-500 uppercase tracking-widest mx-2 min-w-[50px] text-center">
                                    {currentPage} / {totalPages || 1}
                                </span>
                                <button
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-30 transition-opacity"
                                >
                                    <Icon icon="solar:alt-arrow-right-bold" className="text-lg" />
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto flex-1">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="text-[10px] text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">
                                        <th className="py-3 px-2 font-bold text-center whitespace-nowrap">Acciones</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">ID</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">Fecha</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">Código</th>
                                        <th className="py-3 px-2 font-bold min-w-[120px]">Equipo</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">Operador</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">Tipo</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">Área</th>
                                        <th className="py-3 px-2 font-bold min-w-[150px]">Motivo / Falla</th>
                                        <th className="py-3 px-2 font-bold min-w-[150px]">Actividades</th>
                                        <th className="py-3 px-2 font-bold min-w-[140px]">Checklist</th>
                                        <th className="py-3 px-2 font-bold min-w-[130px]">Refacciones</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">H. Inicio</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">H. Fin</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap">T. Total</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap text-center">Firma Op.</th>
                                        <th className="py-3 px-2 font-bold whitespace-nowrap text-center">Firma Sup.</th>
                                        <th className="py-3 px-2 font-bold text-center whitespace-nowrap">Estado Final</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {Array.isArray(currentMaintenanceItems) && currentMaintenanceItems.map((m) => (
                                        <tr key={m._id} className="hover:bg-blue-50/40 transition-colors align-middle">
                                            <td className="py-3 px-2 text-center whitespace-nowrap flex items-center justify-center gap-1">
                                                <button
                                                    onClick={() => handleEdit(m)}
                                                    title="Editar registro"
                                                    className="p-1.5 bg-amber-50 text-amber-600 hover:bg-amber-600 hover:text-white rounded-lg transition-all"
                                                >
                                                    <Icon icon="solar:pen-bold" className="text-base" />
                                                </button>
                                                <button
                                                    onClick={() => handlePrintSingle(m)}
                                                    title="Imprimir Hoja de este Registro"
                                                    className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg transition-all"
                                                >
                                                    <Icon icon="solar:printer-bold" className="text-base" />
                                                </button>
                                            </td>

                                            <td className="py-3 px-2 font-black text-blue-600 whitespace-nowrap">
                                                {m.maintenanceId || 'MNT-0000'}
                                            </td>

                                            <td className="py-3 px-2 text-gray-500 font-semibold whitespace-nowrap">
                                                {m.date ? new Date(m.date.split('T')[0] + 'T00:00:00').toLocaleDateString('es-MX') : '---'}
                                            </td>

                                            <td className="py-3 px-2 font-bold text-gray-800 whitespace-nowrap">
                                                {m.product?.code || 'S/N'}
                                            </td>

                                            <td className="py-3 px-2 text-gray-600 font-medium">
                                                {m.product?.name || 'Equipo'}
                                            </td>

                                            <td className="py-3 px-2 font-bold text-gray-700 whitespace-nowrap">
                                                {m.operator || 'N/A'}
                                            </td>

                                            <td className="py-3 px-2 whitespace-nowrap">
                                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded inline-block ${m.type === 'Preventivo' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                                                    {m.type}
                                                </span>
                                            </td>

                                            <td className="py-3 px-2 text-gray-500 font-semibold whitespace-nowrap">
                                                {m.area}
                                            </td>

                                            <td className="py-3 px-2 text-gray-700 leading-tight">
                                                {m.reason || '---'}
                                            </td>

                                            <td className="py-3 px-2 text-gray-600 leading-tight">
                                                {m.activities || '---'}
                                            </td>

                                            <td className="py-3 px-2">
                                                {m.checklist && m.checklist.length > 0 ? (
                                                    <div className="flex flex-wrap items-center gap-1">
                                                        {m.checklist.map((item, idx) => (
                                                            <span key={idx} className="bg-emerald-50 text-emerald-700 font-semibold px-1.5 py-0.5 rounded-full text-[9px] border border-emerald-100 whitespace-nowrap">
                                                                ✓ {item}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-300 italic text-[10px]">Ninguno</span>
                                                )}
                                            </td>

                                            <td className="py-3 px-2">
                                                {m.spareParts && m.spareParts.length > 0 ? (
                                                    <div className="flex flex-col gap-0.5 justify-center">
                                                        {m.spareParts.map((sp, idx) => (
                                                            <span key={idx} className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-[9px] font-medium whitespace-nowrap">
                                                                {sp.name} <strong className="text-blue-600">(x{sp.quantity})</strong>
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-300 italic text-[10px]">Ninguna</span>
                                                )}
                                            </td>

                                            <td className="py-3 px-2 text-gray-600 font-medium whitespace-nowrap">
                                                {m.startTime || '--:--'}
                                            </td>

                                            <td className="py-3 px-2 text-gray-600 font-medium whitespace-nowrap">
                                                {m.endTime || '--:--'}
                                            </td>

                                            <td className="py-3 px-2 font-bold text-blue-600 whitespace-nowrap">
                                                {m.totalTime || '0h 0m'}
                                            </td>

                                            <td className="py-3 px-2 whitespace-nowrap text-center">
                                                <div className="flex items-center justify-center">
                                                    {m.signatureOperatorUrl ? (
                                                        <img
                                                            src={m.signatureOperatorUrl}
                                                            alt="Firma Op."
                                                            className="w-10 h-6 object-contain border border-gray-200 rounded bg-white p-0.5 shadow-sm"
                                                        />
                                                    ) : (
                                                        <span className="text-gray-300 italic text-[10px]">Sin firma</span>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="py-3 px-2 whitespace-nowrap text-center">
                                                <div className="flex items-center justify-center">
                                                    {m.signatureSupervisorUrl ? (
                                                        <img
                                                            src={m.signatureSupervisorUrl}
                                                            alt="Firma Sup."
                                                            className="w-10 h-6 object-contain border border-gray-200 rounded bg-white p-0.5 shadow-sm"
                                                        />
                                                    ) : (
                                                        <span className="text-gray-300 italic text-[10px]">Sin firma</span>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="py-3 px-2 text-center whitespace-nowrap">
                                                <span className={`text-[9px] font-bold px-2 py-1 rounded-md inline-block ${m.finalState === 'Operando correctamente'
                                                    ? 'bg-green-50 text-green-600'
                                                    : m.finalState === 'Operando con observaciones'
                                                        ? 'bg-amber-50 text-amber-600'
                                                        : 'bg-red-50 text-red-600'
                                                    }`}>
                                                    {m.finalState}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {currentMaintenanceItems.length === 0 && (
                                <div className="py-20 text-center text-gray-300 italic text-sm">No se encontraron registros coincidentes</div>
                            )}
                        </div>
                    </div>

                </div>
            </div>

            <div id="print-section" className="hidden print:block">
                {selectedPrintRecord ? (
                    <PrintSheet record={selectedPrintRecord} />
                ) : (
                    filteredMaintenanceList.map((record) => (
                        <PrintSheet key={record._id} record={record} />
                    ))
                )}
            </div>
        </main>
    );
}