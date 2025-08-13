import { Schema, model, Document } from 'mongoose';

// Product interfaces
export interface IProduct extends Document {
  sku: string;
  name: string;
  description: string;
  category: {
    id: string;
    name: string;
    path: string[];
  };
  brand: {
    id: string;
    name: string;
  };
  pricing: {
    basePrice: number;
    salePrice?: number;
    currency: string;
  };
  inventory: {
    stockQuantity: number;
    lowStockThreshold: number;
    variants?: Array<{
      size?: string;
      color?: string;
      sku: string;
      quantity: number;
    }>;
  };
  attributes: {
    color?: string[];
    size?: string[];
    material?: string;
    gender?: string;
    season?: string;
    [key: string]: any;
  };
  seo: {
    slug: string;
    metaTitle: string;
    metaDescription: string;
    keywords?: string[];
  };
  images: Array<{
    url: string;
    alt: string;
    primary: boolean;
    order: number;
  }>;
  tags: string[];
  status: 'active' | 'inactive' | 'discontinued';
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  // Computed fields
  isLowStock: boolean;
  currentPrice: number;
  isOnSale: boolean;
}

// Product schema
const ProductSchema = new Schema<IProduct>(
  {
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    description: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    category: {
      id: { type: String, required: true },
      name: { type: String, required: true },
      path: [{ type: String }],
    },
    brand: {
      id: { type: String, required: true },
      name: { type: String, required: true },
    },
    pricing: {
      basePrice: {
        type: Number,
        required: true,
        min: 0,
      },
      salePrice: {
        type: Number,
        min: 0,
        validate: {
          validator: function (this: IProduct, value: number) {
            return !value || value < this.pricing.basePrice;
          },
          message: 'Sale price must be less than base price',
        },
      },
      currency: {
        type: String,
        required: true,
        default: 'GBP',
        enum: ['GBP', 'USD', 'EUR'],
      },
    },
    inventory: {
      stockQuantity: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
      },
      lowStockThreshold: {
        type: Number,
        required: true,
        default: 10,
        min: 0,
      },
      variants: [
        {
          size: String,
          color: String,
          sku: { type: String, required: true },
          quantity: { type: Number, required: true, min: 0 },
        },
      ],
    },
    attributes: {
      color: [String],
      size: [String],
      material: String,
      gender: {
        type: String,
        enum: ['men', 'women', 'unisex', 'kids'],
      },
      season: {
        type: String,
        enum: ['spring', 'summer', 'autumn', 'winter', 'all-year'],
      },
    },
    seo: {
      slug: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
      },
      metaTitle: {
        type: String,
        required: true,
        maxlength: 60,
      },
      metaDescription: {
        type: String,
        required: true,
        maxlength: 160,
      },
      keywords: [String],
    },
    images: [
      {
        url: { type: String, required: true },
        alt: { type: String, required: true },
        primary: { type: Boolean, default: false },
        order: { type: Number, default: 0 },
      },
    ],
    tags: [String],
    status: {
      type: String,
      enum: ['active', 'inactive', 'discontinued'],
      default: 'active',
    },
    publishedAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual fields
ProductSchema.virtual('isLowStock').get(function (this: IProduct) {
  return this.inventory.stockQuantity <= this.inventory.lowStockThreshold;
});

ProductSchema.virtual('currentPrice').get(function (this: IProduct) {
  return this.pricing.salePrice || this.pricing.basePrice;
});

ProductSchema.virtual('isOnSale').get(function (this: IProduct) {
  return !!this.pricing.salePrice;
});

// Indexes for search performance
ProductSchema.index({ sku: 1 });
ProductSchema.index({ 'category.id': 1, 'brand.id': 1 });
ProductSchema.index({ 'pricing.basePrice': 1, 'pricing.salePrice': 1 });
ProductSchema.index({ status: 1, publishedAt: 1 });
ProductSchema.index({ tags: 1 });
ProductSchema.index({ 'seo.slug': 1 });
ProductSchema.index({ createdAt: -1 });

// Text index for search
ProductSchema.index(
  {
    name: 'text',
    description: 'text',
    tags: 'text',
    'brand.name': 'text',
    'category.name': 'text',
  },
  {
    weights: {
      name: 10,
      'brand.name': 5,
      'category.name': 3,
      tags: 2,
      description: 1,
    },
  }
);

// Pre-save middleware
ProductSchema.pre('save', function (this: IProduct, next) {
  // Generate slug if not provided
  if (!this.seo.slug) {
    this.seo.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // Ensure at least one image is primary
  if (this.images.length > 0) {
    const hasPrimary = this.images.some((img) => img.primary);
    if (!hasPrimary) {
      this.images[0].primary = true;
    }
  }

  next();
});

// Methods
ProductSchema.methods.updateStock = function (quantity: number) {
  this.inventory.stockQuantity = Math.max(
    0,
    this.inventory.stockQuantity + quantity
  );
  return this.save();
};

ProductSchema.methods.setOnSale = function (salePrice: number) {
  if (salePrice >= this.pricing.basePrice) {
    throw new Error('Sale price must be less than base price');
  }
  this.pricing.salePrice = salePrice;
  return this.save();
};

ProductSchema.methods.removeFromSale = function () {
  this.pricing.salePrice = undefined;
  return this.save();
};

// Static methods
ProductSchema.statics.findByCategory = function (categoryId: string) {
  return this.find({ 'category.id': categoryId, status: 'active' });
};

ProductSchema.statics.findByBrand = function (brandId: string) {
  return this.find({ 'brand.id': brandId, status: 'active' });
};

ProductSchema.statics.findLowStock = function () {
  return this.aggregate([
    {
      $match: { status: 'active' },
    },
    {
      $addFields: {
        isLowStock: {
          $lte: ['$inventory.stockQuantity', '$inventory.lowStockThreshold'],
        },
      },
    },
    {
      $match: { isLowStock: true },
    },
  ]);
};

ProductSchema.statics.searchProducts = function (
  searchTerm: string,
  options: any = {}
) {
  const {
    categoryId,
    brandId,
    minPrice,
    maxPrice,
    tags,
    limit = 20,
    skip = 0,
    sortBy = 'relevance',
  } = options;

  const pipeline: any[] = [
    {
      $match: {
        status: 'active',
        ...(searchTerm && { $text: { $search: searchTerm } }),
        ...(categoryId && { 'category.id': categoryId }),
        ...(brandId && { 'brand.id': brandId }),
        ...(tags && { tags: { $in: Array.isArray(tags) ? tags : [tags] } }),
      },
    },
  ];

  // Price filter
  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceMatch: any = {};
    if (minPrice !== undefined) priceMatch.$gte = minPrice;
    if (maxPrice !== undefined) priceMatch.$lte = maxPrice;

    pipeline.push({
      $addFields: {
        currentPrice: {
          $ifNull: ['$pricing.salePrice', '$pricing.basePrice'],
        },
      },
    });

    pipeline.push({
      $match: { currentPrice: priceMatch },
    });
  }

  // Add score for text search
  if (searchTerm) {
    pipeline.push({
      $addFields: {
        score: { $meta: 'textScore' },
      },
    });
  }

  // Sort
  let sortStage: any = {};
  switch (sortBy) {
    case 'price_asc':
      sortStage = { currentPrice: 1 };
      break;
    case 'price_desc':
      sortStage = { currentPrice: -1 };
      break;
    case 'name':
      sortStage = { name: 1 };
      break;
    case 'newest':
      sortStage = { createdAt: -1 };
      break;
    case 'relevance':
    default:
      sortStage = searchTerm
        ? { score: { $meta: 'textScore' } }
        : { createdAt: -1 };
  }

  pipeline.push({ $sort: sortStage });
  pipeline.push({ $skip: skip });
  pipeline.push({ $limit: limit });

  return this.aggregate(pipeline);
};

export const Product = model<IProduct>('Product', ProductSchema);
