import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/mongodb";
import Maintenance from "@/app/lib/models/Maintenance";
import Product from "@/app/lib/models/Product";

export async function POST(req: Request) {
    try {
        await connectDB();
        const body = await req.json();
        const { equipmentCode, operatorName } = body;

        if (!equipmentCode || !operatorName) {
            return NextResponse.json(
                { error: 'El código del equipo y el operador son obligatorios' }, 
                { status: 400 }
            );
        }

        // 1. Buscar el producto por su código para obtener su ObjectId (_id)
        const product = await Product.findOne({ code: equipmentCode.trim() });
        if (!product) {
            return NextResponse.json(
                { error: 'El código de equipo no existe en el catálogo' }, 
                { status: 404 }
            );
        }

        // 2. Crear el registro usando valores válidos permitidos por los enums del modelo
        const newMaintenance = await Maintenance.create({
            productId: product._id,
            operator: operatorName,
            type: "Preventivo",
            area: "Costura",
            reason: "-",
            activities: "-",
            checklist: [],
            spareParts: [],
            startTime: "-",
            endTime: "-",
            totalTime: "-",
            finalState: "Fuera de servicio",
            signatureOperatorUrl: "-",
            signatureSupervisorUrl: "-",
            status: "En Taller"
        });

        return NextResponse.json({ 
            success: true, 
            message: 'Mantenimiento registrado con éxito',
            data: newMaintenance 
        }, { status: 201 });

    } catch (error: any) {
        console.error("Error en la nueva API de mantenimiento:", error);
        return NextResponse.json(
            { error: error.message || 'Error interno del servidor' }, 
            { status: 500 }
        );
    }
}