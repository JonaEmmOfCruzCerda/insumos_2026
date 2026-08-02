import mongoose, { Schema, model, models } from 'mongoose';

const MaintenanceSchema = new Schema({
    product: { 
        type: Schema.Types.ObjectId, 
        ref: 'Product', 
        required: true 
    },
    quantity: { type: Number, required: true },
    operator: { type: String, required: true }, // NUEVO: Operador que solicitó el mantenimiento
    entryDate: { type: Date, default: Date.now },
    exitDate: { type: Date },
    maintenanceDate: { type: Date },
    observation: { type: String, required: true },
    status: { 
        type: String, 
        enum: ['En Taller', 'Completado'], 
        default: 'En Taller' 
    }
}, { timestamps: true });

const Maintenance = models.Maintenance || model('Maintenance', MaintenanceSchema);
export default Maintenance;