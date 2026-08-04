import { Schema, model, models, Document } from "mongoose";

// Interface para el tipado de TypeScript
export interface IMaintenance extends Document {
  maintenanceId?: string;
  productId: Schema.Types.ObjectId;
  operator: string;
  date: Date;
  type: "Preventivo" | "Correctivo" | "-";
  area: "Costura" | "Corte" | "Montado" | "Tapizado" | "-";
  reason: string;
  activities: string;
  checklist: string[];
  spareParts: Array<{ name: string; quantity: number; notes?: string }>;
  startTime: string;
  endTime: string;
  totalTime: string;
  finalState: "Operando correctamente" | "Operando con observaciones" | "Fuera de servicio";
  signatureOperatorUrl: string;
  signatureSupervisorUrl: string;
  status: "En Taller" | "Completado";
  exitDate?: Date; // <--- CÓDIGO AGREGADO A LA INTERFAZ
}

const SparePartSchema = new Schema({
  name: { type: String, required: true },
  quantity: { type: Number, required: true, default: 1 },
  notes: { type: String, default: "" },
});

const MaintenanceSchema = new Schema<IMaintenance>(
  {
    maintenanceId: { type: String },
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    operator: { type: String, required: true },
    date: { type: Date, required: true, default: Date.now },
    type: {
      type: String,
      enum: ["Preventivo", "Correctivo"],
      default: "Preventivo",
    },
    area: {
      type: String,
      enum: ["Costura", "Corte", "Montado", "Tapizado"],
      default: "Costura",
    },
    reason: { type: String, required: true },
    activities: { type: String, required: true },
    checklist: [{ type: String }],
    spareParts: [SparePartSchema],
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    totalTime: { type: String, required: true },
    finalState: {
      type: String,
      enum: [
        "Operando correctamente",
        "Operando con observaciones",
        "Fuera de servicio",
      ],
      default: "Operando correctamente",
    },
    signatureOperatorUrl: { type: String, required: true },
    signatureSupervisorUrl: { type: String, required: true },
    status: {
      type: String,
      enum: ["En Taller", "Completado"],
      default: "Completado",
    },
    exitDate: { type: Date }, // <--- CÓDIGO AGREGADO AL SCHEMA
  },
  { timestamps: true }
);

// Autogenera el folio MNT-YYYY-XXXX
MaintenanceSchema.pre("save", async function () {
  if (!this.maintenanceId) {
    const MaintenanceModel =
      models.Maintenance || model<IMaintenance>("Maintenance", MaintenanceSchema);
    const count = await MaintenanceModel.countDocuments();
    const year = new Date().getFullYear();
    this.maintenanceId = `MNT-${year}-${(count + 1)
      .toString()
      .padStart(4, "0")}`;
  }
});

// Borra el modelo guardado en memoria para forzar el nuevo Schema en desarrollo
if (models.Maintenance) {
  delete models.Maintenance;
}

export default model<IMaintenance>("Maintenance", MaintenanceSchema);