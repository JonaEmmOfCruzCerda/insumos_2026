"use client";
import { useState, useEffect, useRef } from 'react';
import { Icon } from '@iconify/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as XLSX from 'xlsx';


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
    maintenanceId?: string; // <-- Generado por el Hook pre-save de Mongoose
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
    onSaveSignature: (dataUrl: string) => void;
    onClearSignature: () => void;
}

const SignaturePadCard = ({ title, onSaveSignature, onClearSignature }: SignaturePadProps) => {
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
    }, []);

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
        <div className={`p-4 rounded-2xl border transition-all ${
            isSaved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-gray-50/80 border-gray-200'
        }`}>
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
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1 ${
                        isSaved 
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

export default function MantenimientoPage() {
    const router = useRouter();
    const [initials, setInitials] = useState("...");
    const [menuOpen, setMenuOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    // Listas desde Backend
    const [maintenanceList, setMaintenanceList] = useState<IMaintenance[]>([]);
    const [products, setProducts] = useState<IProduct[]>([]);
    const [operators, setOperators] = useState<IOperator[]>([]);

    // Búsqueda y Autocompletado de Producto
    const [productSearch, setProductSearch] = useState('');
    const [selectedProduct, setSelectedProduct] = useState<IProduct | null>(null);

    // Estado del Formulario
    const [operator, setOperator] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [type, setType] = useState<'Preventivo' | 'Correctivo'>('Preventivo');
    const [area, setArea] = useState<'Costura' | 'Corte' | 'Montado' | 'Tapizado'>('Costura');
    const [reason, setReason] = useState('');
    const [activities, setActivities] = useState('');

    // Checklist
    const [checklistItems] = useState([
        "Inspección mecánica",
        "Limpieza general",
        "Lubricación de componentes",
        "Ajuste de tensión / bandas",
        "Prueba y calibración",
        "Revisión eléctrica",
        "Cambio de filtros / sellos",
        "Inspección de seguridad"
    ]);
    const [checklist, setChecklist] = useState<string[]>([]);

    // Refacciones / Piezas
    const [spareParts, setSpareParts] = useState<ISparePart[]>([]);
    const [partName, setPartName] = useState('');
    const [partQty, setPartQty] = useState('1');
    const [partNotes, setPartNotes] = useState('');

    // Tiempos
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');

    // Estado Final y Firmas en formato Base64
    const [finalState, setFinalState] = useState<'Operando correctamente' | 'Operando con observaciones' | 'Fuera de servicio'>('Operando correctamente');
    const [signatureOperatorUrl, setSignatureOperatorUrl] = useState('');
    const [signatureSupervisorUrl, setSignatureSupervisorUrl] = useState('');

    // Key para reiniciar los canvas de firma tras enviar
    const [sigResetKey, setSigResetKey] = useState(0);

    // Fetch Data
    const fetchMaintenance = async () => {
        try {
            const res = await fetch('/api/maintenance');
            if (res.ok) {
                const data = await res.json();
                setMaintenanceList(data);
            }
        } catch (err) { console.error(err); }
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

    // Handlers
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

        try {
            const res = await fetch('/api/maintenance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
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
                }),
            });

            if (res.ok) {
                alert("Reporte guardado con éxito.");
                // Reset Form
                setSelectedProduct(null);
                setProductSearch('');
                setOperator('');
                setReason('');
                setActivities('');
                setChecklist([]);
                setSpareParts([]);
                setStartTime('');
                setEndTime('');
                setSignatureOperatorUrl('');
                setSignatureSupervisorUrl('');
                setSigResetKey(prev => prev + 1);
                fetchMaintenance();
            } else {
                const err = await res.json();
                alert(err.error || "Error al registrar mantenimiento");
            }
        } catch (err) {
            alert("Error de red al intentar guardar.");
        } finally {
            setLoading(false);
        }
    };

    const exportToExcel = () => {
        if (maintenanceList.length === 0) return alert("No hay registros para exportar");

        const dataToExport = maintenanceList.map(m => ({
            "ID Mantenimiento": m.maintenanceId || 'N/A',
            "Código Equipo": m.product?.code || 'N/A',
            "Equipo/Herramienta": m.product?.name || '---',
            "Operador": m.operator || 'Sin Asignar',
            "Fecha": new Date(m.date).toLocaleDateString('es-MX'),
            "Tipo": m.type,
            "Área": m.area,
            "Motivo / Falla": m.reason,
            "Actividades Realizadas": m.activities,
            "Tiempo Intervención": m.totalTime,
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

    return (
        <main className="min-h-screen bg-[#f4f7fa] pb-20" onClick={() => setMenuOpen(false)}>
            {/* Header */}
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

            <div className="px-6 lg:px-10 max-w-[1600px] mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* --- FORMULARIO DE MANTENIMIENTO --- */}
                    <div className="lg:col-span-6 bg-white p-6 lg:p-8 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                                <Icon icon="solar:clipboard-add-bold" className="text-2xl" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-gray-800 uppercase tracking-tight">Reporte de Mantenimiento</h2>
                                <p className="text-[11px] font-semibold text-gray-400">Ingreso completo para base de datos</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">

                            {/* 1. Datos Generales */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:info-circle-bold" /> 1. Datos Generales
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Búsqueda de Producto */}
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

                                    {/* Operador / Técnico */}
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

                                    {/* Fecha */}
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

                                    {/* Tipo de Mantenimiento */}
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

                                    {/* Área / Sección */}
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

                            {/* 2. Descripción */}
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
                                        placeholder="Descripción breve del fallo o causa del servicio..."
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Actividades Realizadas</label>
                                    <textarea
                                        value={activities}
                                        onChange={(e) => setActivities(e.target.value)}
                                        className="w-full border border-gray-100 text-gray-800 bg-gray-50 rounded-xl p-3 text-sm outline-none focus:border-blue-300 h-20 resize-none"
                                        placeholder="Detalle de reparación, cambios, desensamble..."
                                        required
                                    />
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            {/* 3. Puntos Verificados (Badges) */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:check-square-bold" /> 3. Puntos Verificados (Checklist)
                                </h3>

                                <div className="flex flex-wrap gap-2 bg-gray-50/80 p-4 rounded-xl border border-gray-100">
                                    {checklistItems.map((item, idx) => {
                                        const isSelected = checklist.includes(item);
                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => handleChecklistToggle(item)}
                                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 border active:scale-95 ${
                                                    isSelected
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

                            {/* 4. Refacciones */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:box-bold" /> 4. Refacciones / Materiales Utilizados
                                </h3>

                                <div className="grid grid-cols-12 gap-2">
                                    <input
                                        type="text"
                                        placeholder="Pieza/Repuesto"
                                        value={partName}
                                        onChange={(e) => setPartName(e.target.value)}
                                        className="col-span-5 border-b border-gray-200 py-1 text-xs outline-none focus:border-blue-500"
                                    />
                                    <input
                                        type="number"
                                        placeholder="Cant."
                                        value={partQty}
                                        onChange={(e) => setPartQty(e.target.value)}
                                        min="1"
                                        className="col-span-2 border-b border-gray-200 py-1 text-xs outline-none focus:border-blue-500 text-center"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Notas"
                                        value={partNotes}
                                        onChange={(e) => setPartNotes(e.target.value)}
                                        className="col-span-3 border-b border-gray-200 py-1 text-xs outline-none focus:border-blue-500"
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

                            {/* 5. Tiempos de Intervención */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:clock-circle-bold" /> 5. Tiempos de Intervención
                                </h3>

                                <div className="grid grid-cols-3 gap-4 items-center">
                                    <div>
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Hora Inicio</label>
                                        <input
                                            type="time"
                                            value={startTime}
                                            onChange={(e) => setStartTime(e.target.value)}
                                            className="w-full border-b border-gray-200 py-1 text-xs outline-none focus:border-blue-500 font-bold"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Hora Término</label>
                                        <input
                                            type="time"
                                            value={endTime}
                                            onChange={(e) => setEndTime(e.target.value)}
                                            className="w-full border-b border-gray-200 py-1 text-xs outline-none focus:border-blue-500 font-bold"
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

                            {/* 6. Estado Final y FIRMAS */}
                            <div className="space-y-4">
                                <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                                    <Icon icon="solar:verified-check-bold" /> 6. Estado Final y Firmas Digitales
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
                                        onSaveSignature={(dataUrl) => setSignatureOperatorUrl(dataUrl)}
                                        onClearSignature={() => setSignatureOperatorUrl('')}
                                    />
                                    <SignaturePadCard
                                        key={`sup-${sigResetKey}`}
                                        title="Firma del Supervisor"
                                        onSaveSignature={(dataUrl) => setSignatureSupervisorUrl(dataUrl)}
                                        onClearSignature={() => setSignatureSupervisorUrl('')}
                                    />
                                </div>
                            </div>

                            {/* Botón Submit */}
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-slate-900 text-white py-4 rounded-xl font-bold flex justify-center items-center gap-2 hover:bg-blue-600 transition-all shadow-lg active:scale-95 disabled:bg-gray-300 uppercase text-xs tracking-widest"
                            >
                                <Icon icon="solar:diskette-bold" className="text-lg" />
                                {loading ? 'Guardando...' : 'Guardar Reporte en Base de Datos'}
                            </button>
                        </form>
                    </div>

                    {/* --- HISTORIAL DE REPORTES --- */}
                    <div className="lg:col-span-6 bg-white p-6 lg:p-8 rounded-2xl shadow-sm border border-gray-100">
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
                            <div>
                                <h2 className="text-lg font-black text-gray-800 uppercase tracking-tight">Historial de Reportes</h2>
                            </div>
                            <button
                                onClick={exportToExcel}
                                className="bg-green-50 text-green-600 px-4 py-2 rounded-xl border border-green-100 hover:bg-green-600 hover:text-white transition-all font-bold text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-sm"
                            >
                                <Icon icon="solar:file-download-bold" className="text-lg" />
                                Exportar Excel
                            </button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="text-[10px] text-gray-400 uppercase tracking-widest border-b border-gray-50">
                                        <th className="py-3 font-bold">ID / Equipo</th>
                                        <th className="py-3">Área/Tipo</th>
                                        <th className="py-3">Técnico</th>
                                        <th className="py-3">Firmas</th>
                                        <th className="py-3 text-center">Estado</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {maintenanceList.map((m) => (
                                        <tr key={m._id} className="hover:bg-blue-50/50 transition-colors">
                                            {/* RENDER DEL MNT-XXXX EN LA TABLA */}
                                            <td className="py-4">
                                                <span className="text-[10px] font-black text-blue-600 block tracking-wider">
                                                    {m.maintenanceId || 'MNT-0000'}
                                                </span>
                                                <p className="font-bold text-gray-800 text-xs">{m.product?.code || 'S/N'}</p>
                                                <p className="text-[10px] text-gray-500 truncate max-w-[120px]">{m.product?.name || 'Equipo'}</p>
                                            </td>

                                            <td className="py-4">
                                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                                    m.type === 'Preventivo' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                                                }`}>
                                                    {m.type}
                                                </span>
                                                <p className="text-[10px] text-gray-400 font-semibold mt-1">{m.area}</p>
                                            </td>

                                            <td className="py-4">
                                                <span className="text-xs font-bold text-gray-700 block">{m.operator || 'N/A'}</span>
                                                <span className="text-[9px] text-gray-400">{m.totalTime}</span>
                                            </td>

                                            <td className="py-4">
                                                <div className="flex items-center gap-2">
                                                    {m.signatureOperatorUrl ? (
                                                        <div className="group relative">
                                                            <img
                                                                src={m.signatureOperatorUrl}
                                                                alt="Firma Operador"
                                                                className="w-10 h-6 object-contain border border-gray-200 rounded bg-white p-0.5 shadow-sm"
                                                            />
                                                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 hidden group-hover:block bg-black text-white text-[9px] px-1.5 py-0.5 rounded z-10 whitespace-nowrap">
                                                                Op.
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[9px] text-gray-300 italic">Sin Op.</span>
                                                    )}

                                                    {m.signatureSupervisorUrl ? (
                                                        <div className="group relative">
                                                            <img
                                                                src={m.signatureSupervisorUrl}
                                                                alt="Firma Supervisor"
                                                                className="w-10 h-6 object-contain border border-gray-200 rounded bg-white p-0.5 shadow-sm"
                                                            />
                                                            <span className="absolute bottom-full left-1/2 -translate-x-1/2 hidden group-hover:block bg-black text-white text-[9px] px-1.5 py-0.5 rounded z-10 whitespace-nowrap">
                                                                Sup.
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[9px] text-gray-300 italic">Sin Sup.</span>
                                                    )}
                                                </div>
                                            </td>

                                            <td className="py-4 text-center">
                                                <span className={`text-[9px] font-bold px-2 py-1 rounded-md block ${
                                                    m.finalState === 'Operando correctamente' 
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
                            {maintenanceList.length === 0 && (
                                <div className="py-20 text-center text-gray-300 italic text-sm">No hay registros guardados en la base de datos</div>
                            )}
                        </div>
                    </div>

                </div>
            </div>
        </main>
    );
}