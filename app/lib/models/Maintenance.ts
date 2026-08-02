import { Schema, model, models } from "mongoose";

const SparePartSchema = new Schema({
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    notes: { type: String, default: "" }
});

const MaintenanceSchema = new Schema(
    {
        // --- ID AUTOMÁTICO (MNT-XXXX) ---
        maintenanceId: { type: String, unique: true },

        product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
        operator: { type: String, required: true },
        date: { type: Date, required: true },
        type: { type: String, enum: ["Preventivo", "Correctivo"], required: true },
        area: { type: String, enum: ["Costura", "Corte", "Montado", "Tapizado"], required: true },
        
        // Descripción
        reason: { type: String, required: true },
        activities: { type: String, required: true },
        
        // Checklist (Array de strings con las tareas)
        checklist: [{ type: String }],
        
        // Refacciones / Materiales
        spareParts: [SparePartSchema],
        
        // Tiempos de intervención
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        totalTime: { type: String, required: true },
        
        // Estado final
        finalState: { 
            type: String, 
            enum: ["Operando correctamente", "Operando con observaciones", "Fuera de servicio"], 
            required: true 
        },
        
        // --- FIRMAS EN FORMATO IMAGEN (Base64) ---
        signatureOperatorUrl: { type: String, required: true },
        signatureSupervisorUrl: { type: String, required: true },
        
        // Estado general del registro
        status: { type: String, enum: ["En Taller", "Completado"], default: "Completado" }
    },
    { timestamps: true }
);


// Generador automático del ID de mantenimiento (MNT-0001, MNT-0002, etc.)
MaintenanceSchema.pre("save", async function () {
    if (!this.maintenanceId) {
        const lastRecord = await (this.constructor as any).findOne({}, {}, { sort: { createdAt: -1 } });
        let nextNumber = 1;

        if (lastRecord && lastRecord.maintenanceId) {
            const currentNum = parseInt(lastRecord.maintenanceId.replace("MNT-", ""), 10);
            if (!isNaN(currentNum)) {
                nextNumber = currentNum + 1;
            }
        }

        this.maintenanceId = `MNT-${String(nextNumber).padStart(4, "0")}`;
    }
});

export default models.Maintenance || model("Maintenance", MaintenanceSchema);