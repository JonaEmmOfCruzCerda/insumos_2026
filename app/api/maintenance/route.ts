import { connectDB } from "@/app/lib/mongodb";
import Maintenance from "@/app/lib/models/Maintenance";
import Product from "@/app/lib/models/Product";
import { NextResponse } from "next/server";

export async function GET() {
    try {
        await connectDB();
        const data = await Maintenance.find()
            .populate('product', 'code name')
            .sort({ createdAt: -1 });
        return NextResponse.json(data);
    } catch (error) {
        return NextResponse.json({ error: "Error al obtener mantenimientos" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        await connectDB();
        const { productId, quantity, observation, isDynamic, maintenanceDate } = await req.json();

        const product = await Product.findById(productId);
        if (!product) return NextResponse.json({ error: "No encontrado" }, { status: 404 });

        let maintenanceData: any = {
            product: productId,
            quantity,
            observation,
            status: 'En Taller'
        };

        if (isDynamic) {
            const dateObj = maintenanceDate ? new Date(maintenanceDate) : new Date();
            maintenanceData = {
                ...maintenanceData,
                entryDate: dateObj,
                exitDate: dateObj,
                maintenanceDate: dateObj,
                status: 'Completado'
            };
        }

        const newMaintenance = await Maintenance.create(maintenanceData);

        return NextResponse.json(newMaintenance, { status: 201 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Error al procesar" }, { status: 500 });
    }
}