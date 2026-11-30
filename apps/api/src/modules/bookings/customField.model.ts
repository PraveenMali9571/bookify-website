import mongoose, { Schema, Document } from 'mongoose';
import { ICustomFieldDefinition } from '@bookify/shared-types';

export interface CustomFieldDefinitionDocument
  extends Omit<ICustomFieldDefinition, '_id'>,
    Document {}

const CustomFieldDefinitionSchema = new Schema<CustomFieldDefinitionDocument>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    label: { type: String, required: true, trim: true },
    fieldType: { type: String, enum: ['TEXT', 'NUMBER', 'DATE'], default: 'TEXT' },
    required: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
    showInExport: { type: Boolean, default: true },
    exportHeader: { type: String, trim: true },
    createdBy: { type: String, trim: true },
  },
  { timestamps: true, bufferCommands: false }
);

CustomFieldDefinitionSchema.index({ isActive: 1, sortOrder: 1 });

export const CustomFieldDefinitionModel = mongoose.model<CustomFieldDefinitionDocument>(
  'CustomFieldDefinition',
  CustomFieldDefinitionSchema
);
