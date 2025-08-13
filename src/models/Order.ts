import { Schema, model, Document } from 'mongoose';

// Order status enum
export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

// Payment status enum
export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

// Order item interface
export interface IOrderItem {
  productId: string;
  productSku: string;
  productName: string;
  variant?: {
    size?: string;
    color?: string;
    sku?: string;
  };
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  discountAmount?: number;
}

// Shipping address interface
export interface IShippingAddress {
  firstName: string;
  lastName: string;
  company?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  postcode: string;
  country: string;
  phone?: string;
  email?: string;
}

// Order interface
export interface IOrder extends Document {
  orderNumber: string;
  customer: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  items: IOrderItem[];
  pricing: {
    subtotal: number;
    tax: number;
    shipping: number;
    discount: number;
    total: number;
    currency: string;
  };
  shipping: {
    address: IShippingAddress;
    method: string;
    cost: number;
    estimatedDelivery?: Date;
    trackingNumber?: string;
    carrier?: string;
  };
  payment: {
    method: string;
    provider?: string;
    transactionId?: string;
    status: PaymentStatus;
    paidAt?: Date;
    refundedAt?: Date;
    refundAmount?: number;
  };
  status: OrderStatus;
  statusHistory: Array<{
    status: OrderStatus;
    timestamp: Date;
    note?: string;
    updatedBy?: string;
  }>;
  notes?: string;
  tags?: string[];
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
  // Computed fields
  totalItems: number;
  isPaid: boolean;
  canCancel: boolean;
  canRefund: boolean;
}

// Order item schema
const OrderItemSchema = new Schema<IOrderItem>(
  {
    productId: {
      type: String,
      required: true,
      ref: 'Product',
    },
    productSku: {
      type: String,
      required: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    variant: {
      size: String,
      color: String,
      sku: String,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

// Shipping address schema
const ShippingAddressSchema = new Schema<IShippingAddress>(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      trim: true,
    },
    addressLine1: {
      type: String,
      required: true,
      trim: true,
    },
    addressLine2: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    postcode: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      default: 'UK',
    },
    phone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
  },
  { _id: false }
);

// Order schema
const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      id: {
        type: String,
        required: true,
        ref: 'Customer',
      },
      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
      },
      firstName: {
        type: String,
        required: true,
        trim: true,
      },
      lastName: {
        type: String,
        required: true,
        trim: true,
      },
    },
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => items.length > 0,
        message: 'Order must have at least one item',
      },
    },
    pricing: {
      subtotal: {
        type: Number,
        required: true,
        min: 0,
      },
      tax: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      shipping: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      discount: {
        type: Number,
        default: 0,
        min: 0,
      },
      total: {
        type: Number,
        required: true,
        min: 0,
      },
      currency: {
        type: String,
        required: true,
        default: 'GBP',
        enum: ['GBP', 'USD', 'EUR'],
      },
    },
    shipping: {
      address: {
        type: ShippingAddressSchema,
        required: true,
      },
      method: {
        type: String,
        required: true,
        enum: ['standard', 'express', 'next-day', 'click-collect'],
      },
      cost: {
        type: Number,
        required: true,
        min: 0,
      },
      estimatedDelivery: Date,
      trackingNumber: String,
      carrier: String,
    },
    payment: {
      method: {
        type: String,
        required: true,
        enum: ['card', 'paypal', 'klarna', 'apple-pay', 'google-pay'],
      },
      provider: String,
      transactionId: String,
      status: {
        type: String,
        enum: Object.values(PaymentStatus),
        default: PaymentStatus.PENDING,
      },
      paidAt: Date,
      refundedAt: Date,
      refundAmount: {
        type: Number,
        min: 0,
      },
    },
    status: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.PENDING,
    },
    statusHistory: [
      {
        status: {
          type: String,
          enum: Object.values(OrderStatus),
          required: true,
        },
        timestamp: {
          type: Date,
          required: true,
          default: Date.now,
        },
        note: String,
        updatedBy: String,
      },
    ],
    notes: String,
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
OrderSchema.virtual('totalItems').get(function (this: IOrder) {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

OrderSchema.virtual('isPaid').get(function (this: IOrder) {
  return this.payment.status === PaymentStatus.COMPLETED;
});

OrderSchema.virtual('canCancel').get(function (this: IOrder) {
  return [OrderStatus.PENDING, OrderStatus.CONFIRMED].includes(this.status);
});

OrderSchema.virtual('canRefund').get(function (this: IOrder) {
  return (
    this.isPaid &&
    [OrderStatus.DELIVERED, OrderStatus.SHIPPED].includes(this.status)
  );
});

// Indexes
OrderSchema.index({ orderNumber: 1 });
OrderSchema.index({ 'customer.id': 1, createdAt: -1 });
OrderSchema.index({ 'customer.email': 1 });
OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ 'payment.status': 1 });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ updatedAt: -1 });

// Pre-save middleware
OrderSchema.pre('save', function (this: IOrder, next) {
  // Generate order number if not provided
  if (!this.orderNumber) {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0');
    this.orderNumber = `ORD-${timestamp}-${random}`;
  }

  // Add status to history if status changed
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      timestamp: new Date(),
      note: `Status changed to ${this.status}`,
    });
  }

  // Calculate totals
  if (this.isModified('items') || this.isModified('pricing')) {
    this.pricing.subtotal = this.items.reduce(
      (total, item) => total + item.totalPrice,
      0
    );

    // Calculate tax (20% VAT for UK)
    this.pricing.tax = this.pricing.subtotal * 0.2;

    // Calculate shipping (free over £50)
    this.pricing.shipping = this.pricing.subtotal >= 50 ? 0 : 5.99;

    // Calculate total
    this.pricing.total =
      this.pricing.subtotal +
      this.pricing.tax +
      this.pricing.shipping -
      this.pricing.discount;
  }

  next();
});

// Methods
OrderSchema.methods.updateStatus = function (
  newStatus: OrderStatus,
  note?: string,
  updatedBy?: string
) {
  this.status = newStatus;
  this.statusHistory.push({
    status: newStatus,
    timestamp: new Date(),
    note: note || `Status updated to ${newStatus}`,
    updatedBy,
  });
  return this.save();
};

OrderSchema.methods.markAsPaid = function (
  transactionId: string,
  provider?: string
) {
  this.payment.status = PaymentStatus.COMPLETED;
  this.payment.paidAt = new Date();
  this.payment.transactionId = transactionId;
  if (provider) this.payment.provider = provider;

  // Auto-update order status to confirmed
  if (this.status === OrderStatus.PENDING) {
    this.status = OrderStatus.CONFIRMED;
  }

  return this.save();
};

OrderSchema.methods.addTrackingInfo = function (
  trackingNumber: string,
  carrier: string
) {
  this.shipping.trackingNumber = trackingNumber;
  this.shipping.carrier = carrier;
  this.status = OrderStatus.SHIPPED;
  return this.save();
};

OrderSchema.methods.processRefund = function (amount?: number) {
  const refundAmount = amount || this.pricing.total;
  this.payment.status = PaymentStatus.REFUNDED;
  this.payment.refundedAt = new Date();
  this.payment.refundAmount = refundAmount;
  this.status = OrderStatus.REFUNDED;
  return this.save();
};

// Static methods
OrderSchema.statics.findByCustomer = function (
  customerId: string,
  options: any = {}
) {
  const { limit = 20, skip = 0, status } = options;
  const query: any = { 'customer.id': customerId };
  if (status) query.status = status;

  return this.find(query).sort({ createdAt: -1 }).limit(limit).skip(skip);
};

OrderSchema.statics.findByStatus = function (
  status: OrderStatus,
  options: any = {}
) {
  const { limit = 20, skip = 0 } = options;
  return this.find({ status }).sort({ createdAt: -1 }).limit(limit).skip(skip);
};

OrderSchema.statics.getOrderStats = function (
  startDate?: Date,
  endDate?: Date
) {
  const matchStage: any = {};
  if (startDate || endDate) {
    matchStage.createdAt = {};
    if (startDate) matchStage.createdAt.$gte = startDate;
    if (endDate) matchStage.createdAt.$lte = endDate;
  }

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$pricing.total' },
        averageOrderValue: { $avg: '$pricing.total' },
        ordersByStatus: {
          $push: {
            status: '$status',
            total: '$pricing.total',
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalOrders: 1,
        totalRevenue: 1,
        averageOrderValue: 1,
        ordersByStatus: 1,
      },
    },
  ]);
};

export const Order = model<IOrder>('Order', OrderSchema);
