import { Schema, model, Document } from 'mongoose';

// Inventory status enum
export enum InventoryStatus {
  IN_STOCK = 'in_stock',
  LOW_STOCK = 'low_stock',
  OUT_OF_STOCK = 'out_of_stock',
  DISCONTINUED = 'discontinued',
}

// Inventory movement type enum
export enum MovementType {
  STOCK_IN = 'stock_in',
  STOCK_OUT = 'stock_out',
  ADJUSTMENT = 'adjustment',
  TRANSFER = 'transfer',
  DAMAGED = 'damaged',
  RETURNED = 'returned',
  RESERVED = 'reserved',
  RELEASED = 'released',
}

// Inventory movement interface
export interface IInventoryMovement {
  type: MovementType;
  quantity: number;
  reason: string;
  reference?: string; // Order ID, Transfer ID, etc.
  performedBy: string;
  timestamp: Date;
  notes?: string;
}

// Reservation interface
export interface IReservation {
  id: string;
  orderId?: string;
  customerId?: string;
  quantity: number;
  expiresAt: Date;
  createdAt: Date;
  status: 'active' | 'confirmed' | 'expired' | 'cancelled';
}

// Location interface for multi-warehouse support
export interface ILocation {
  warehouseId: string;
  warehouseName: string;
  zone?: string;
  aisle?: string;
  shelf?: string;
  bin?: string;
}

// Inventory interface
export interface IInventory extends Document {
  productId: string;
  productSku: string;
  productName: string;
  location: ILocation;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number; // Virtual field
  lowStockThreshold: number;
  reorderLevel: number;
  reorderQuantity: number;
  status: InventoryStatus;
  movements: IInventoryMovement[];
  reservations: IReservation[];
  costPerUnit: number;
  totalValue: number; // Virtual field
  lastMovementDate: Date;
  lastStockCheckDate?: Date;
  expiryDate?: Date; // For perishable items
  batchNumber?: string;
  supplierInfo?: {
    supplierId: string;
    supplierName: string;
    leadTimeDays: number;
  };
  tags?: string[];
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  // Computed fields
  isLowStock: boolean;
  isOutOfStock: boolean;
  needsReorder: boolean;
  daysOfStock: number;
}

// Inventory movement schema
const InventoryMovementSchema = new Schema<IInventoryMovement>(
  {
    type: {
      type: String,
      enum: Object.values(MovementType),
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    reference: {
      type: String,
      trim: true,
    },
    performedBy: {
      type: String,
      required: true,
      trim: true,
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

// Reservation schema
const ReservationSchema = new Schema<IReservation>(
  {
    id: {
      type: String,
      required: true,
    },
    orderId: String,
    customerId: String,
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    createdAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'confirmed', 'expired', 'cancelled'],
      default: 'active',
    },
  },
  { _id: false }
);

// Location schema
const LocationSchema = new Schema<ILocation>(
  {
    warehouseId: {
      type: String,
      required: true,
    },
    warehouseName: {
      type: String,
      required: true,
      trim: true,
    },
    zone: String,
    aisle: String,
    shelf: String,
    bin: String,
  },
  { _id: false }
);

// Inventory schema
const InventorySchema = new Schema<IInventory>(
  {
    productId: {
      type: String,
      required: true,
      ref: 'Product',
    },
    productSku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: LocationSchema,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    reservedQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      required: true,
      min: 0,
      default: 10,
    },
    reorderLevel: {
      type: Number,
      required: true,
      min: 0,
      default: 20,
    },
    reorderQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 100,
    },
    status: {
      type: String,
      enum: Object.values(InventoryStatus),
      default: InventoryStatus.IN_STOCK,
    },
    movements: [InventoryMovementSchema],
    reservations: [ReservationSchema],
    costPerUnit: {
      type: Number,
      required: true,
      min: 0,
    },
    lastMovementDate: {
      type: Date,
      default: Date.now,
    },
    lastStockCheckDate: Date,
    expiryDate: Date,
    batchNumber: String,
    supplierInfo: {
      supplierId: String,
      supplierName: String,
      leadTimeDays: {
        type: Number,
        min: 0,
        default: 7,
      },
    },
    tags: [String],
    metadata: Schema.Types.Mixed,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual fields
InventorySchema.virtual('availableQuantity').get(function (this: IInventory) {
  return Math.max(0, this.quantity - this.reservedQuantity);
});

InventorySchema.virtual('totalValue').get(function (this: IInventory) {
  return this.quantity * this.costPerUnit;
});

InventorySchema.virtual('isLowStock').get(function (this: IInventory) {
  return this.availableQuantity <= this.lowStockThreshold;
});

InventorySchema.virtual('isOutOfStock').get(function (this: IInventory) {
  return this.availableQuantity === 0;
});

InventorySchema.virtual('needsReorder').get(function (this: IInventory) {
  return this.availableQuantity <= this.reorderLevel;
});

InventorySchema.virtual('daysOfStock').get(function (this: IInventory) {
  // Calculate based on average daily usage from movements
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentMovements = this.movements.filter(
    (m) => m.timestamp >= thirtyDaysAgo && m.type === MovementType.STOCK_OUT
  );

  if (recentMovements.length === 0) return Infinity;

  const totalUsed = recentMovements.reduce(
    (sum, m) => sum + Math.abs(m.quantity),
    0
  );
  const dailyUsage = totalUsed / 30;

  return dailyUsage > 0
    ? Math.floor(this.availableQuantity / dailyUsage)
    : Infinity;
});

// Indexes
InventorySchema.index(
  { productId: 1, 'location.warehouseId': 1 },
  { unique: true }
);
InventorySchema.index({ productSku: 1 });
InventorySchema.index({ status: 1 });
InventorySchema.index({ 'location.warehouseId': 1 });
InventorySchema.index({ lastMovementDate: -1 });
InventorySchema.index({ expiryDate: 1 });

// Compound indexes for common queries
InventorySchema.index({ quantity: 1, lowStockThreshold: 1 });
InventorySchema.index({ reservedQuantity: 1, quantity: 1 });

// Pre-save middleware
InventorySchema.pre('save', function (this: IInventory, next) {
  // Update status based on quantity
  if (this.availableQuantity === 0) {
    this.status = InventoryStatus.OUT_OF_STOCK;
  } else if (this.isLowStock) {
    this.status = InventoryStatus.LOW_STOCK;
  } else {
    this.status = InventoryStatus.IN_STOCK;
  }

  // Clean up expired reservations
  const now = new Date();
  this.reservations = this.reservations.filter((reservation) => {
    if (reservation.expiresAt < now && reservation.status === 'active') {
      reservation.status = 'expired';
      return false; // Remove expired reservations
    }
    return true;
  });

  // Recalculate reserved quantity
  this.reservedQuantity = this.reservations
    .filter((r) => r.status === 'active')
    .reduce((sum, r) => sum + r.quantity, 0);

  next();
});

// Methods
InventorySchema.methods.addStock = function (
  quantity: number,
  reason: string,
  performedBy: string,
  reference?: string,
  notes?: string
) {
  this.quantity += quantity;
  this.movements.push({
    type: MovementType.STOCK_IN,
    quantity,
    reason,
    reference,
    performedBy,
    timestamp: new Date(),
    notes,
  });
  this.lastMovementDate = new Date();
  return this.save();
};

InventorySchema.methods.removeStock = function (
  quantity: number,
  reason: string,
  performedBy: string,
  reference?: string,
  notes?: string
) {
  if (quantity > this.availableQuantity) {
    throw new Error('Insufficient stock available');
  }

  this.quantity -= quantity;
  this.movements.push({
    type: MovementType.STOCK_OUT,
    quantity: -quantity,
    reason,
    reference,
    performedBy,
    timestamp: new Date(),
    notes,
  });
  this.lastMovementDate = new Date();
  return this.save();
};

InventorySchema.methods.adjustStock = function (
  newQuantity: number,
  reason: string,
  performedBy: string,
  notes?: string
) {
  const difference = newQuantity - this.quantity;
  this.quantity = newQuantity;
  this.movements.push({
    type: MovementType.ADJUSTMENT,
    quantity: difference,
    reason,
    performedBy,
    timestamp: new Date(),
    notes,
  });
  this.lastMovementDate = new Date();
  return this.save();
};

InventorySchema.methods.reserveStock = function (
  reservationId: string,
  quantity: number,
  expiresAt: Date,
  orderId?: string,
  customerId?: string
) {
  if (quantity > this.availableQuantity) {
    throw new Error('Insufficient stock available for reservation');
  }

  this.reservations.push({
    id: reservationId,
    orderId,
    customerId,
    quantity,
    expiresAt,
    createdAt: new Date(),
    status: 'active',
  });

  this.movements.push({
    type: MovementType.RESERVED,
    quantity: -quantity,
    reason: 'Stock reserved',
    reference: reservationId,
    performedBy: 'system',
    timestamp: new Date(),
  });

  return this.save();
};

InventorySchema.methods.confirmReservation = function (
  reservationId: string,
  performedBy: string
) {
  const reservation = this.reservations.find(
    (r: any) => r.id === reservationId
  );
  if (!reservation) {
    throw new Error('Reservation not found');
  }

  reservation.status = 'confirmed';
  this.quantity -= reservation.quantity;

  this.movements.push({
    type: MovementType.STOCK_OUT,
    quantity: -reservation.quantity,
    reason: 'Reservation confirmed',
    reference: reservationId,
    performedBy,
    timestamp: new Date(),
  });

  return this.save();
};

InventorySchema.methods.releaseReservation = function (
  reservationId: string,
  performedBy: string
) {
  const reservationIndex = this.reservations.findIndex(
    (r: any) => r.id === reservationId
  );
  if (reservationIndex === -1) {
    throw new Error('Reservation not found');
  }

  const reservation = this.reservations[reservationIndex];
  reservation.status = 'cancelled';

  this.movements.push({
    type: MovementType.RELEASED,
    quantity: reservation.quantity,
    reason: 'Reservation released',
    reference: reservationId,
    performedBy,
    timestamp: new Date(),
  });

  // Remove the reservation
  this.reservations.splice(reservationIndex, 1);

  return this.save();
};

// Static methods
InventorySchema.statics.findLowStock = function (warehouseId?: string) {
  const pipeline: any[] = [
    {
      $addFields: {
        availableQuantity: { $subtract: ['$quantity', '$reservedQuantity'] },
        isLowStock: {
          $lte: [
            { $subtract: ['$quantity', '$reservedQuantity'] },
            '$lowStockThreshold',
          ],
        },
      },
    },
    {
      $match: {
        isLowStock: true,
        ...(warehouseId && { 'location.warehouseId': warehouseId }),
      },
    },
  ];

  return this.aggregate(pipeline);
};

InventorySchema.statics.findOutOfStock = function (warehouseId?: string) {
  const pipeline: any[] = [
    {
      $addFields: {
        availableQuantity: { $subtract: ['$quantity', '$reservedQuantity'] },
      },
    },
    {
      $match: {
        availableQuantity: { $lte: 0 },
        ...(warehouseId && { 'location.warehouseId': warehouseId }),
      },
    },
  ];

  return this.aggregate(pipeline);
};

InventorySchema.statics.getStockSummary = function (warehouseId?: string) {
  const matchStage: any = {};
  if (warehouseId) matchStage['location.warehouseId'] = warehouseId;

  return this.aggregate([
    { $match: matchStage },
    {
      $addFields: {
        availableQuantity: { $subtract: ['$quantity', '$reservedQuantity'] },
        totalValue: { $multiply: ['$quantity', '$costPerUnit'] },
      },
    },
    {
      $group: {
        _id: null,
        totalProducts: { $sum: 1 },
        totalQuantity: { $sum: '$quantity' },
        totalReserved: { $sum: '$reservedQuantity' },
        totalAvailable: { $sum: '$availableQuantity' },
        totalValue: { $sum: '$totalValue' },
        lowStockCount: {
          $sum: {
            $cond: [
              { $lte: ['$availableQuantity', '$lowStockThreshold'] },
              1,
              0,
            ],
          },
        },
        outOfStockCount: {
          $sum: {
            $cond: [{ $lte: ['$availableQuantity', 0] }, 1, 0],
          },
        },
      },
    },
  ]);
};

InventorySchema.statics.findByProduct = function (
  productId: string,
  warehouseId?: string
) {
  const query: any = { productId };
  if (warehouseId) query['location.warehouseId'] = warehouseId;
  return this.find(query);
};

InventorySchema.statics.findExpiringItems = function (
  days: number = 30,
  warehouseId?: string
) {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + days);

  const query: any = {
    expiryDate: { $exists: true, $lte: expiryDate },
    quantity: { $gt: 0 },
  };

  if (warehouseId) query['location.warehouseId'] = warehouseId;

  return this.find(query).sort({ expiryDate: 1 });
};

export const Inventory = model<IInventory>('Inventory', InventorySchema);
