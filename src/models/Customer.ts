import { Schema, model, Document } from 'mongoose';

// Customer interface
export interface ICustomer extends Document {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  dateOfBirth?: Date;
  gender?: 'male' | 'female' | 'other' | 'prefer-not-to-say';
  addresses: Array<{
    id: string;
    type: 'billing' | 'shipping';
    isDefault: boolean;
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
  }>;
  preferences: {
    marketing: {
      email: boolean;
      sms: boolean;
      phone: boolean;
    };
    currency: string;
    language: string;
    newsletter: boolean;
  };
  loyalty?: {
    tierLevel: 'bronze' | 'silver' | 'gold' | 'platinum';
    points: number;
    totalSpent: number;
    joinDate: Date;
  };
  tags?: string[];
  notes?: string;
  status: 'active' | 'inactive' | 'suspended';
  lastLoginAt?: Date;
  emailVerifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  // Computed fields
  fullName: string;
  defaultBillingAddress?: any;
  defaultShippingAddress?: any;
}

// Address schema
const AddressSchema = new Schema(
  {
    id: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['billing', 'shipping'],
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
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
  },
  { _id: false }
);

// Customer schema
const CustomerSchema = new Schema<ICustomer>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email',
      ],
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    phone: {
      type: String,
      trim: true,
    },
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer-not-to-say'],
    },
    addresses: [AddressSchema],
    preferences: {
      marketing: {
        email: { type: Boolean, default: true },
        sms: { type: Boolean, default: false },
        phone: { type: Boolean, default: false },
      },
      currency: {
        type: String,
        default: 'GBP',
        enum: ['GBP', 'USD', 'EUR'],
      },
      language: {
        type: String,
        default: 'en',
        enum: ['en', 'es', 'fr', 'de'],
      },
      newsletter: { type: Boolean, default: true },
    },
    loyalty: {
      tierLevel: {
        type: String,
        enum: ['bronze', 'silver', 'gold', 'platinum'],
        default: 'bronze',
      },
      points: { type: Number, default: 0, min: 0 },
      totalSpent: { type: Number, default: 0, min: 0 },
      joinDate: { type: Date, default: Date.now },
    },
    tags: [String],
    notes: String,
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
    },
    lastLoginAt: Date,
    emailVerifiedAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual fields
CustomerSchema.virtual('fullName').get(function (this: ICustomer) {
  return `${this.firstName} ${this.lastName}`;
});

CustomerSchema.virtual('defaultBillingAddress').get(function (this: ICustomer) {
  return this.addresses.find(
    (addr) => addr.type === 'billing' && addr.isDefault
  );
});

CustomerSchema.virtual('defaultShippingAddress').get(function (
  this: ICustomer
) {
  return this.addresses.find(
    (addr) => addr.type === 'shipping' && addr.isDefault
  );
});

// Indexes
CustomerSchema.index({ email: 1 });
CustomerSchema.index({ status: 1 });
CustomerSchema.index({ 'loyalty.tierLevel': 1 });
CustomerSchema.index({ createdAt: -1 });
CustomerSchema.index({ lastLoginAt: -1 });

export const Customer = model<ICustomer>('Customer', CustomerSchema);

// Export all models
export * from './Product';
export * from './Order';
export * from './Inventory';
