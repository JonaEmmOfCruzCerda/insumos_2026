import { connectDB } from "@/app/lib/mongodb";
import Maintenance from "@/app/lib/models/Maintenance";
import Product from "@/app/lib/models/Product";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        await connectDB();
        const data = await Maintenance.find()
            .populate('product', 'code name category')
            .sort({ createdAt: -1 });
        return NextResponse.json(data);
    } catch (error) {
        console.error("Error en GET /api/maintenance:", error);
        return NextResponse.json({ error: "Error al obtener mantenimientos" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        await connectDB();
        const body = await req.json();

        const { 
            productId, 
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
            totalTime, 
            finalState, 
            signatureOperatorUrl, 
            signatureSupervisorUrl 
        } = body;

        // Validaciones requeridas
        if (!productId || !operator || !reason || !activities) {
            return NextResponse.json({ error: "Faltan campos obligatorios" }, { status: 400 });
        }

        // Validación de firmas
        if (!signatureOperatorUrl || !signatureSupervisorUrl) {
            return NextResponse.json({ error: "Se requieren ambas firmas digitales para registrar el reporte" }, { status: 400 });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
        }

        // Al ejecutar Maintenance.create, se ejecuta automáticamente MaintenanceSchema.pre("save")
        const newMaintenance = await Maintenance.create({
            product: productId,
            operator,
            date: date ? new Date(date) : new Date(),
            type,
            area,
            reason,
            activities,
            checklist: checklist || [],
            spareParts: spareParts || [],
            startTime,
            endTime,
            totalTime,
            finalState,
            signatureOperatorUrl,
            signatureSupervisorUrl,
            status: 'Completado'
        });

        return NextResponse.json(newMaintenance, { status: 201 });
    } catch (error) {
        console.error("Error en POST /api/maintenance:", error);
        return NextResponse.json({ error: "Error al procesar el mantenimiento" }, { status: 500 });
    }
}