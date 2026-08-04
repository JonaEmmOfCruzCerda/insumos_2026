"use client";
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Icon } from '@iconify/react';
import { useRouter } from 'next/navigation';

interface ITempItem {
    key: string;
    _id: string;
    code: string;
    name: string;
    category: string;
    quantity: number;
}

interface IProduct {
    _id: string;
    code: string;
    name: string;
    category: string;
    stock: number;
}

export default function OperatorRequestPage() {
    const router = useRouter();
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [initials, setInitials] = useState("...");
    const [operator, setOperator] = useState({ id: '', name: '', area: '' });

    const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
    const [requestStatus, setRequestStatus] = useState<string | null>(null);

    const [dbProducts, setDbProducts] = useState<IProduct[]>([]);
    const [loadingTable, setLoadingTable] = useState(true);

    // --- ESTADOS PARA BÚSQUEDA Y PAGINACIÓN ---
    const [catalogSearch, setCatalogSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    const [code, setCode] = useState('');
    const [quantity, setQuantity] = useState('');
    const [loadingSearch, setLoadingSearch] = useState(false);
    const [searchError, setSearchError] = useState('');
    const [validProduct, setValidProduct] = useState<{ _id: string, name: string, category: string } | null>(null);
    const [addedItems, setAddedItems] = useState<ITempItem[]>([]);
    const [submitError, setSubmitError] = useState('');
    const [loadingSubmit, setLoadingSubmit] = useState(false);
    const [showMaintenanceCard, setShowMaintenanceCard] = useState(false);
    const [equipmentCode, setEquipmentCode] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);

    // --- LÓGICA DE FILTRADO PARA LA TABLA ---
    const filteredProducts = useMemo(() => {
        return dbProducts.filter(product =>
            product.code.toLowerCase().includes(catalogSearch.toLowerCase()) ||
            product.name.toLowerCase().includes(catalogSearch.toLowerCase())
        );
    }, [dbProducts, catalogSearch]);

    // --- LÓGICA DE PAGINACIÓN ---
    useEffect(() => {
        setCurrentPage(1);
    }, [catalogSearch, rowsPerPage]);

    const totalPages = Math.ceil(filteredProducts.length / rowsPerPage);
    const currentItems = filteredProducts.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    const checkStatus = useCallback(async (id: string) => {
        if (!id || id === 'undefined' || id === 'null') return;
        try {
            const res = await fetch(`/api/requests/${id}`);
            if (res.ok) {
                const data = await res.json();
                if (data.status && data.status !== requestStatus) {
                    setRequestStatus(data.status);
                    localStorage.setItem("activeRequestStatus", data.status);
                }
            }
        } catch (error) {
            console.error("Error consultando estado:", error);
        }
    }, [requestStatus]);

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (activeRequestId && activeRequestId !== 'undefined' && requestStatus === 'Pendiente') {
            interval = setInterval(() => checkStatus(activeRequestId), 5000);
        }
        return () => clearInterval(interval);
    }, [activeRequestId, requestStatus, checkStatus]);

    const fetchProducts = useCallback(async () => {
        try {
            const res = await fetch('/api/products');
            const data = await res.json();
            if (res.ok) setDbProducts(data);
        } finally {
            setLoadingTable(false);
        }
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const userData = localStorage.getItem("user");
        if (!userData) { router.replace('/'); return; }

        try {
            const user = JSON.parse(userData);
            const opId = user._id || user.id;

            setOperator({
                id: String(opId),
                name: user.name || 'Operador',
                area: user.area || 'General'
            });

            const savedId = localStorage.getItem("activeRequestId");
            const savedStatus = localStorage.getItem("activeRequestStatus");

            if (savedId && savedId !== 'undefined' && savedId !== 'null') {
                setActiveRequestId(savedId);
                setRequestStatus(savedStatus || 'Pendiente');
            }

            const names = (user.name || "OP").split(" ");
            setInitials(names.map((n: string) => n[0]).join("").toUpperCase().substring(0, 3));
            setIsAuthorized(true);
            fetchProducts();
        } catch (error) { router.replace('/'); }
    }, [router, fetchProducts]);

    const handleCodeBlur = async () => {
        if (!code.trim()) return;
        setLoadingSearch(true);
        setSearchError('');
        try {
            const res = await fetch(`/api/products/autocomplete?code=${encodeURIComponent(code.trim())}`);
            const data = await res.json();
            if (res.ok) setValidProduct(data);
            else setSearchError(data.error || 'No encontrado');
        } finally { setLoadingSearch(false); }
    };

    const handleAddItem = (e: React.MouseEvent) => {
        e.preventDefault();
        const qty = parseInt(quantity);
        if (!validProduct || isNaN(qty) || qty <= 0) return;
        setAddedItems([...addedItems, {
            key: `${validProduct._id}-${Date.now()}`,
            _id: validProduct._id,
            code: code.trim(),
            name: validProduct.name,
            category: validProduct.category,
            quantity: qty
        }]);
        setCode(''); setQuantity(''); setValidProduct(null);
    };

    const handleSubmitFinalRequest = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (addedItems.length === 0) return;
        setLoadingSubmit(true);
        setSubmitError('');

        try {
            const res = await fetch('/api/requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    operatorId: operator.id,
                    items: addedItems.map(i => ({
                        product: i._id,
                        quantityRequested: i.quantity
                    }))
                }),
            });

            const data = await res.json();

            if (res.ok) {
                const newId = data.requestId || data._id || data.id;

                if (newId) {
                    const stringId = String(newId);
                    setAddedItems([]);
                    setActiveRequestId(stringId);
                    setRequestStatus('Pendiente');
                    localStorage.setItem("activeRequestId", stringId);
                    localStorage.setItem("activeRequestStatus", 'Pendiente');
                } else {
                    setSubmitError("Solicitud enviada, pero el servidor no retornó el ID.");
                }
            } else {
                setSubmitError(data.error || "Error al procesar la solicitud");
            }
        } catch (err) {
            setSubmitError('Error de red.');
        } finally {
            setLoadingSubmit(false);
        }
    };

    const closeStatusCard = () => {
        setActiveRequestId(null);
        setRequestStatus(null);
        localStorage.removeItem("activeRequestId");
        localStorage.removeItem("activeRequestStatus");
    };

    const filteredCodeProducts = useMemo(() => {
        if (!equipmentCode.trim()) return [];
        return dbProducts.filter(product =>
            product.code.toLowerCase().includes(equipmentCode.toLowerCase()) ||
            product.name.toLowerCase().includes(equipmentCode.toLowerCase())
        );
    }, [dbProducts, equipmentCode]);

    if (!isAuthorized) return null;

    return (
        <main className="min-h-screen bg-[#f4f7fa] p-6 lg:p-10">
            {/* Header */}
            <div className="flex justify-end items-center mb-8 gap-6">

                <div className="flex gap-4 items-center border border-gray-100 bg-white p-4 rounded-xl shadow-sm">
                    <div className="w-10 h-10 bg-[#0095ff] rounded-full flex items-center justify-center text-white font-bold text-xs tracking-wider">{initials}</div>
                    <div>
                        <p className="font-bold text-gray-800 leading-none">{operator.name}</p>
                        <p className="text-xs text-gray-400 mt-1">{operator.area}</p>
                    </div>
                </div>

                <div className='relative'>
                    <button
                        onClick={() => setShowMaintenanceCard(!showMaintenanceCard)}
                        className='text-gray-400 bg-white p-4 rounded-full border border-gray-100 shadow-sm hover:text-red-500 transition-all active:scale-90'
                    >
                        <Icon icon='ix:maintenance' className='text-2xl' />
                    </button>

                    {showMaintenanceCard && (
                        <div className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 p-6 z-50 animate-in fade-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="font-bold text-gray-800 text-sm">Solicitar Mantenimiento</h4>
                                <button
                                    onClick={() => setShowMaintenanceCard(false)}
                                    className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                    <Icon icon="solar:close-circle-bold" className="text-xl" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div className="relative">
                                    <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Código del Equipo</label>
                                    <div className="flex items-center text-gray-600 border border-gray-200 rounded-xl px-3 py-2 focus-within:border-blue-500 bg-gray-50">
                                        <Icon icon="glyphs:barcode-duo" className="text-gray-400 text-xl mr-2" />
                                        <input
                                            type="text"
                                            value={equipmentCode}
                                            onChange={(e) => {
                                                setEquipmentCode(e.target.value);
                                                setShowSuggestions(true);
                                            }}
                                            onFocus={() => setShowSuggestions(true)}
                                            onBlur={() => {
                                                // Pequeño retraso para permitir hacer clic en la sugerencia antes de desmontar
                                                setTimeout(() => setShowSuggestions(false), 200);
                                            }}
                                            placeholder="Ej. EQ-001 o Nombre"
                                            className="w-full outline-none text-gray-800 font-medium bg-transparent text-sm"
                                        />
                                    </div>

                                    {/* Lista flotante de sugerencias corregida */}
                                    {showSuggestions && filteredCodeProducts.length > 0 && (
                                        <div className="absolute left-0 right-0 top-full bg-white border border-gray-200 shadow-2xl rounded-xl mt-1 max-h-48 overflow-y-auto z-[999] divide-y divide-gray-50">
                                            {filteredCodeProducts.map((product) => (
                                                <div
                                                    key={product._id}
                                                    onMouseDown={(e) => e.preventDefault()} // Previene que el blur cierre antes del click
                                                    onClick={() => {
                                                        setEquipmentCode(product.code);
                                                        setShowSuggestions(false);
                                                    }}
                                                    className="p-3 hover:bg-blue-50 cursor-pointer text-xs transition-colors flex justify-between items-center bg-white"
                                                >
                                                    <div>
                                                        <span className="font-bold text-gray-800">{product.code}</span>
                                                        <span className="text-gray-500 ml-2">{product.name}</span>
                                                    </div>
                                                    <span className="bg-gray-100 text-gray-500 text-[9px] px-2 py-0.5 rounded font-bold uppercase">
                                                        {product.category}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={async () => {
                                        if (!equipmentCode.trim()) {
                                            alert("Por favor ingresa o selecciona un código de equipo.");
                                            return;
                                        }

                                        try {
                                            // Apuntamos a la nueva ruta de la API
                                            const res = await fetch('/api/maintenance-request', {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({
                                                    equipmentCode: equipmentCode.trim(),
                                                    operatorName: operator.name
                                                })
                                            });

                                            const data = await res.json();

                                            if (res.ok) {
                                                alert("Mantenimiento solicitado correctamente.");
                                                setShowMaintenanceCard(false);
                                                setEquipmentCode('');
                                            } else {
                                                alert(data.error || "Ocurrió un error al registrar.");
                                            }
                                        } catch (error) {
                                            console.error("Error de red:", error);
                                            alert("Error de red al intentar guardar el registro.");
                                        }
                                    }}
                                    className="w-full bg-[#0095ff] text-white py-3 rounded-xl flex items-center justify-center gap-2 font-bold hover:bg-blue-600 transition-all text-xs"
                                >
                                    Solicitar Registro
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <button
                    onClick={() => { localStorage.clear(); window.location.href = '/'; }}
                    className="text-gray-400 bg-white p-4 rounded-full border border-gray-100 shadow-sm hover:text-red-500 transition-all active:scale-90"
                >
                    <Icon icon="solar:logout-2-linear" className="text-2xl" />
                </button>
            </div>

            <div className="flex flex-col lg:flex-row gap-10">
                {/* Columna Izquierda */}
                <div className="lg:w-1/3 flex flex-col gap-8">
                    {activeRequestId && activeRequestId !== 'undefined' && (
                        <div className={`p-8 rounded-2xl shadow-xl border-2 transition-all duration-500 transform scale-100 ${requestStatus === 'Pendiente' ? 'bg-blue-50 border-blue-200' :
                            requestStatus === 'Aprobada' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                            }`}>
                            <div className="flex items-center gap-4 mb-4">
                                <Icon
                                    icon={requestStatus === 'Pendiente' ? "solar:clock-circle-bold-duotone" : requestStatus === 'Aprobada' ? "solar:check-circle-bold" : "solar:close-circle-bold"}
                                    className={`text-4xl ${requestStatus === 'Pendiente' ? 'text-blue-500 animate-pulse' : requestStatus === 'Aprobada' ? 'text-green-500' : 'text-red-500'}`}
                                />
                                <h3 className="font-bold text-gray-800 text-lg uppercase tracking-tight">
                                    {requestStatus === 'Pendiente' ? 'Revisión en curso' :
                                        requestStatus === 'Aprobada' ? 'Aprobado' : 'Rechazado'}
                                </h3>
                            </div>
                            <p className="text-xs text-gray-600 mb-6 leading-relaxed">
                                {requestStatus === 'Pendiente' ? 'Hemos recibido tu lista. En breve el administrador dará respuesta.' :
                                    requestStatus === 'Aprobada' ? 'Todo listo. Puedes retirar tus productos en el almacén.' :
                                        'Tu solicitud no pudo ser procesada. Intenta de nuevo o pregunta al jefe de área.'}
                            </p>
                            {requestStatus !== 'Pendiente' && (
                                <button onClick={closeStatusCard} className="w-full bg-gray-800 text-white py-3 rounded-xl text-xs font-bold hover:bg-black transition-all">
                                    Cerrar Notificación
                                </button>
                            )}
                        </div>
                    )}

                    <div className={`bg-white p-8 rounded-2xl shadow-sm border border-gray-100 relative transition-opacity ${activeRequestId && requestStatus === 'Pendiente' ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
                        {loadingSearch && <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10 rounded-2xl"><Icon icon="solar:restart-linear" className="text-4xl text-blue-500 animate-spin" /></div>}
                        <h3 className="font-bold text-gray-800 mb-6">Nuevo Insumo</h3>
                        <div className="space-y-6">
                            <div>
                                <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Código de Barras</label>
                                <div className="flex items-center text-gray-600 border-b border-gray-100 focus-within:border-blue-500 py-2">
                                    <Icon icon="glyphs:barcode-duo" className="text-gray-600 text-xl mr-2" />
                                    <input type="text" value={code} onChange={(e) => setCode(e.target.value)} onBlur={handleCodeBlur} placeholder="PIN-01" className="w-full outline-none text-gray-800 font-medium bg-transparent" />
                                </div>
                                {searchError && <p className="text-red-500 text-[10px] mt-1 font-bold">{searchError}</p>}
                                {validProduct && <p className="text-blue-500 text-[10px] mt-1 font-bold">✓ {validProduct.name}</p>}
                            </div>
                            <div>
                                <label className="text-gray-400 text-[10px] font-bold uppercase mb-1 block">Cantidad</label>
                                <div className="flex items-center text-gray-600 border-b border-gray-100 focus-within:border-blue-500 py-2">
                                    <Icon icon="f7:number-square-fill" className="text-gray-600 text-xl mr-2" />
                                    <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0" className="w-full outline-none text-gray-800 font-medium bg-transparent" disabled={!validProduct} />
                                </div>
                            </div>
                            <button type="button" onClick={handleAddItem} disabled={!validProduct} className="w-full bg-[#0095ff] text-white py-3 rounded-xl flex items-center justify-center gap-2 font-bold hover:bg-blue-600 disabled:bg-gray-100 transition-all">
                                <Icon icon="solar:box-plus-bold" /> Añadir a lista
                            </button>
                        </div>
                    </div>

                    <div className={`bg-white p-8 rounded-2xl shadow-sm border border-gray-100 transition-opacity ${activeRequestId && requestStatus === 'Pendiente' ? 'opacity-30 pointer-events-none' : 'opacity-100'}`}>
                        <h3 className="font-bold text-gray-800 mb-6 text-xl">Confirmar</h3>
                        <div className="space-y-3 mb-8 max-h-64 overflow-y-auto pr-2">
                            {addedItems.length === 0 && <p className="text-center py-10 text-gray-300 text-sm italic">Sin elementos</p>}
                            {addedItems.map((item) => (
                                <div key={item.key} className="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-100">
                                    <div>
                                        <p className="text-sm font-bold text-gray-800">{item.name}</p>
                                        <p className="text-[10px] text-gray-400">{item.code} x{item.quantity}</p>
                                    </div>
                                    <button onClick={() => setAddedItems(addedItems.filter(i => i.key !== item.key))} className="text-gray-300 hover:text-red-500"><Icon icon="solar:close-circle-bold" className="text-xl" /></button>
                                </div>
                            ))}
                        </div>
                        <button onClick={handleSubmitFinalRequest} disabled={loadingSubmit || addedItems.length === 0} className="w-full bg-gray-800 text-white py-4 rounded-xl flex items-center justify-center gap-2 font-bold hover:bg-black shadow-lg disabled:bg-gray-100 transition-all">
                            {loadingSubmit ? <Icon icon="solar:restart-linear" className="animate-spin text-xl" /> : 'Confirmar Pedido'}
                        </button>
                        {submitError && <p className="text-red-500 text-xs text-center mt-4 font-bold">{submitError}</p>}
                    </div>
                </div>

                {/* Columna Derecha: Catálogo */}
                <div className="lg:w-2/3 bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                    <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 gap-4 border-b border-gray-100 pb-4">
                        <div className="flex items-center gap-3">
                            <h3 className="text-2xl font-bold text-gray-800">Catálogo</h3>
                            <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mt-1">
                                {filteredProducts.length} prod.
                            </span>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-4 w-full xl:w-auto">
                            <div className="relative w-full sm:w-64">
                                <Icon icon="solar:magnifer-linear" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
                                <input
                                    type="text"
                                    placeholder="Buscar código o nombre..."
                                    value={catalogSearch}
                                    onChange={(e) => setCatalogSearch(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-gray-700"
                                />
                            </div>

                            <div className="flex items-center gap-2 text-gray-600 text-sm font-medium w-full sm:w-auto justify-end">
                                <div className="flex items-center border border-gray-200 rounded-lg px-3 py-1.5 bg-white shadow-sm">
                                    <select
                                        value={rowsPerPage}
                                        onChange={(e) => setRowsPerPage(Number(e.target.value))}
                                        className="bg-transparent outline-none cursor-pointer text-xs font-bold text-gray-600"
                                    >
                                        <option value={5}>5</option>
                                        <option value={10}>10</option>
                                        <option value={25}>25</option>
                                        <option value={50}>50</option>
                                    </select>
                                </div>
                                <div className="flex items-center gap-1 bg-gray-50 rounded-xl px-2 py-1 border border-gray-200">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-30 transition-opacity"
                                    >
                                        <Icon icon="solar:alt-arrow-left-bold" className="text-xl" />
                                    </button>
                                    <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest mx-2 min-w-[40px] text-center">
                                        {currentPage} / {totalPages || 1}
                                    </span>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages || totalPages === 0}
                                        className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-30 transition-opacity"
                                    >
                                        <Icon icon="solar:alt-arrow-right-bold" className="text-xl" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        {loadingTable ? (
                            <div className="py-20 text-center"><Icon icon="solar:restart-linear" className="animate-spin text-4xl text-blue-500 mx-auto" /></div>
                        ) : (
                            <table className="w-full text-sm text-left">
                                <thead className="text-[10px] text-gray-400 uppercase border-b border-gray-50">
                                    <tr>
                                        <th className="px-4 py-4 font-bold">Código</th>
                                        <th className="px-4 py-4 font-bold">Descripción</th>
                                        <th className="px-4 py-4 font-bold text-center">Categoría</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {currentItems.map((product) => (
                                        <tr key={product._id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-4 py-5 font-bold text-gray-700">{product.code}</td>
                                            <td className="px-4 py-5 text-gray-500">{product.name}</td>
                                            <td className="px-4 py-5 text-center">
                                                <span className="bg-gray-100 text-gray-500 text-[9px] px-2 py-1 rounded font-bold uppercase tracking-wider">{product.category}</span>
                                            </td>
                                        </tr>
                                    ))}
                                    {currentItems.length === 0 && (
                                        <tr>
                                            <td colSpan={3} className="py-10 text-center text-gray-400 italic">No se encontraron coincidencias</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}