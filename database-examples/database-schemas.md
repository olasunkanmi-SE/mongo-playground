# Database Design Examples

## SQL Server E-commerce Schema

### Core Tables
```sql
-- Products table with indexing strategy
CREATE TABLE Products (
    ProductId INT IDENTITY(1,1) PRIMARY KEY,
    SKU NVARCHAR(50) NOT NULL UNIQUE,
    Name NVARCHAR(255) NOT NULL,
    Description NVARCHAR(MAX),
    CategoryId INT NOT NULL,
    BrandId INT NOT NULL,
    Price DECIMAL(10,2) NOT NULL,
    StockQuantity INT NOT NULL DEFAULT 0,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    
    INDEX IX_Products_Category (CategoryId),
    INDEX IX_Products_Brand (BrandId),
    INDEX IX_Products_Price (Price),
    INDEX IX_Products_SKU (SKU),
    INDEX IX_Products_Name (Name)
);

-- Orders table with partitioning
CREATE TABLE Orders (
    OrderId UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    CustomerId INT NOT NULL,
    OrderNumber NVARCHAR(20) NOT NULL UNIQUE,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Pending',
    TotalAmount DECIMAL(10,2) NOT NULL,
    OrderDate DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    ShippingAddress NVARCHAR(MAX),
    PaymentMethod NVARCHAR(50),
    
    INDEX IX_Orders_Customer (CustomerId),
    INDEX IX_Orders_Date (OrderDate),
    INDEX IX_Orders_Status (Status)
) ON [PRIMARY];

-- Order items with proper foreign keys
CREATE TABLE OrderItems (
    OrderItemId INT IDENTITY(1,1) PRIMARY KEY,
    OrderId UNIQUEIDENTIFIER NOT NULL,
    ProductId INT NOT NULL,
    Quantity INT NOT NULL,
    UnitPrice DECIMAL(10,2) NOT NULL,
    TotalPrice AS (Quantity * UnitPrice) PERSISTED,
    
    FOREIGN KEY (OrderId) REFERENCES Orders(OrderId),
    FOREIGN KEY (ProductId) REFERENCES Products(ProductId),
    INDEX IX_OrderItems_Order (OrderId),
    INDEX IX_OrderItems_Product (ProductId)
);
```

### Performance Optimization Queries
```sql
-- Efficient product search with full-text search
CREATE FULLTEXT CATALOG ProductCatalog AS DEFAULT;
CREATE FULLTEXT INDEX ON Products(Name, Description) 
KEY INDEX PK_Products ON ProductCatalog;

-- Optimized product search procedure
CREATE PROCEDURE SearchProducts
    @SearchTerm NVARCHAR(255) = NULL,
    @CategoryId INT = NULL,
    @MinPrice DECIMAL(10,2) = NULL,
    @MaxPrice DECIMAL(10,2) = NULL,
    @PageNumber INT = 1,
    @PageSize INT = 20
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @Offset INT = (@PageNumber - 1) * @PageSize;
    
    WITH ProductSearch AS (
        SELECT 
            p.ProductId,
            p.SKU,
            p.Name,
            p.Price,
            p.StockQuantity,
            c.Name AS CategoryName,
            b.Name AS BrandName,
            ROW_NUMBER() OVER (ORDER BY p.Name) AS RowNum
        FROM Products p
        INNER JOIN Categories c ON p.CategoryId = c.CategoryId
        INNER JOIN Brands b ON p.BrandId = b.BrandId
        WHERE 
            p.IsActive = 1
            AND (@SearchTerm IS NULL OR CONTAINS((p.Name, p.Description), @SearchTerm))
            AND (@CategoryId IS NULL OR p.CategoryId = @CategoryId)
            AND (@MinPrice IS NULL OR p.Price >= @MinPrice)
            AND (@MaxPrice IS NULL OR p.Price <= @MaxPrice)
            AND p.StockQuantity > 0
    )
    SELECT * FROM ProductSearch
    WHERE RowNum > @Offset AND RowNum <= @Offset + @PageSize;
END;

-- Sales analytics query
SELECT 
    p.Name AS ProductName,
    c.Name AS CategoryName,
    SUM(oi.Quantity) AS TotalQuantitySold,
    SUM(oi.TotalPrice) AS TotalRevenue,
    AVG(oi.UnitPrice) AS AveragePrice
FROM OrderItems oi
INNER JOIN Products p ON oi.ProductId = p.ProductId
INNER JOIN Categories c ON p.CategoryId = c.CategoryId
INNER JOIN Orders o ON oi.OrderId = o.OrderId
WHERE o.OrderDate >= DATEADD(MONTH, -3, GETUTCDATE())
    AND o.Status = 'Completed'
GROUP BY p.ProductId, p.Name, c.Name
ORDER BY TotalRevenue DESC;
```

## MongoDB E-commerce Schema

### Product Collection
```javascript
// Product document structure
{
  "_id": ObjectId("..."),
  "sku": "SPD-12345",
  "name": "Nike Air Max 270",
  "description": "Comfortable running shoes with Air Max technology",
  "category": {
    "id": "shoes",
    "name": "Shoes",
    "path": ["fashion", "footwear", "shoes"]
  },
  "brand": {
    "id": "nike",
    "name": "Nike"
  },
  "pricing": {
    "basePrice": 129.99,
    "salePrice": 99.99,
    "currency": "GBP"
  },
  "inventory": {
    "stockQuantity": 150,
    "lowStockThreshold": 10,
    "variants": [
      {
        "size": "UK 8",
        "color": "Black",
        "sku": "SPD-12345-BK-8",
        "quantity": 25
      }
    ]
  },
  "attributes": {
    "color": ["Black", "White"],
    "size": ["UK 7", "UK 8", "UK 9", "UK 10"],
    "material": "Synthetic",
    "gender": "Unisex"
  },
  "seo": {
    "slug": "nike-air-max-270-black",
    "metaTitle": "Nike Air Max 270 - Comfortable Running Shoes",
    "metaDescription": "Shop Nike Air Max 270 running shoes..."
  },
  "images": [
    {
      "url": "https://cdn.example.com/products/spd-12345-1.jpg",
      "alt": "Nike Air Max 270 - Front View",
      "primary": true
    }
  ],
  "tags": ["running", "sports", "nike", "air-max"],
  "isActive": true,
  "createdAt": ISODate("2023-01-15T10:00:00Z"),
  "updatedAt": ISODate("2023-08-13T15:30:00Z")
}

// Indexes for product collection
db.products.createIndex({ "sku": 1 }, { unique: true })
db.products.createIndex({ "name": "text", "description": "text", "tags": "text" })
db.products.createIndex({ "category.id": 1, "brand.id": 1 })
db.products.createIndex({ "pricing.salePrice": 1 })
db.products.createIndex({ "isActive": 1, "inventory.stockQuantity": 1 })
```

### Order Collection
```javascript
// Order document structure
{
  "_id": ObjectId("..."),
  "orderNumber": "ORD-2023-001234",
  "customer": {
    "id": ObjectId("..."),
    "email": "customer@example.com",
    "name": "John Doe"
  },
  "items": [
    {
      "productId": ObjectId("..."),
      "sku": "SPD-12345-BK-8",
      "name": "Nike Air Max 270",
      "variant": {
        "size": "UK 8",
        "color": "Black"
      },
      "quantity": 1,
      "unitPrice": 99.99,
      "totalPrice": 99.99
    }
  ],
  "pricing": {
    "subtotal": 99.99,
    "tax": 20.00,
    "shipping": 5.99,
    "discount": 0.00,
    "total": 125.98,
    "currency": "GBP"
  },
  "shipping": {
    "address": {
      "street": "123 Main Street",
      "city": "London",
      "postcode": "SW1A 1AA",
      "country": "UK"
    },
    "method": "Standard Delivery",
    "estimatedDelivery": ISODate("2023-08-18T00:00:00Z")
  },
  "payment": {
    "method": "Credit Card",
    "provider": "Stripe",
    "transactionId": "pi_1234567890",
    "status": "Completed"
  },
  "status": "Processing",
  "statusHistory": [
    {
      "status": "Pending",
      "timestamp": ISODate("2023-08-13T10:00:00Z"),
      "note": "Order received"
    },
    {
      "status": "Processing",
      "timestamp": ISODate("2023-08-13T11:00:00Z"),
      "note": "Payment confirmed"
    }
  ],
  "createdAt": ISODate("2023-08-13T10:00:00Z"),
  "updatedAt": ISODate("2023-08-13T11:00:00Z")
}

// Indexes for order collection
db.orders.createIndex({ "orderNumber": 1 }, { unique: true })
db.orders.createIndex({ "customer.id": 1, "createdAt": -1 })
db.orders.createIndex({ "status": 1, "createdAt": -1 })
db.orders.createIndex({ "payment.status": 1 })
```

### Aggregation Pipelines

#### Sales Analytics
```javascript
// Monthly sales by category
db.orders.aggregate([
  {
    $match: {
      "status": "Completed",
      "createdAt": {
        $gte: ISODate("2023-01-01"),
        $lt: ISODate("2024-01-01")
      }
    }
  },
  {
    $unwind: "$items"
  },
  {
    $lookup: {
      from: "products",
      localField: "items.productId",
      foreignField: "_id",
      as: "product"
    }
  },
  {
    $unwind: "$product"
  },
  {
    $group: {
      _id: {
        year: { $year: "$createdAt" },
        month: { $month: "$createdAt" },
        category: "$product.category.name"
      },
      totalRevenue: { $sum: "$items.totalPrice" },
      totalQuantity: { $sum: "$items.quantity" },
      orderCount: { $sum: 1 }
    }
  },
  {
    $sort: { "_id.year": 1, "_id.month": 1, "totalRevenue": -1 }
  }
]);

// Top selling products
db.orders.aggregate([
  {
    $match: {
      "status": "Completed",
      "createdAt": { $gte: ISODate("2023-07-01") }
    }
  },
  {
    $unwind: "$items"
  },
  {
    $group: {
      _id: "$items.productId",
      totalQuantity: { $sum: "$items.quantity" },
      totalRevenue: { $sum: "$items.totalPrice" },
      averagePrice: { $avg: "$items.unitPrice" }
    }
  },
  {
    $lookup: {
      from: "products",
      localField: "_id",
      foreignField: "_id",
      as: "product"
    }
  },
  {
    $unwind: "$product"
  },
  {
    $project: {
      productName: "$product.name",
      sku: "$product.sku",
      totalQuantity: 1,
      totalRevenue: 1,
      averagePrice: 1
    }
  },
  {
    $sort: { totalQuantity: -1 }
  },
  {
    $limit: 20
  }
]);
```

## Database Performance Optimization

### SQL Server Optimization
```sql
-- Partitioning large tables by date
CREATE PARTITION FUNCTION OrderDatePartition (DATETIME2)
AS RANGE RIGHT FOR VALUES 
('2023-01-01', '2023-04-01', '2023-07-01', '2023-10-01', '2024-01-01');

CREATE PARTITION SCHEME OrderDateScheme
AS PARTITION OrderDatePartition
TO (OrderQ1, OrderQ2, OrderQ3, OrderQ4, OrderCurrent);

-- Index maintenance
CREATE PROCEDURE MaintainIndexes
AS
BEGIN
    -- Rebuild fragmented indexes
    DECLARE @sql NVARCHAR(4000);
    DECLARE index_cursor CURSOR FOR
    SELECT 
        'ALTER INDEX ' + i.name + ' ON ' + OBJECT_NAME(i.object_id) + ' REBUILD;'
    FROM sys.indexes i
    INNER JOIN sys.dm_db_index_physical_stats(DB_ID(), NULL, NULL, NULL, 'LIMITED') ps
        ON i.object_id = ps.object_id AND i.index_id = ps.index_id
    WHERE ps.avg_fragmentation_in_percent > 30;
    
    OPEN index_cursor;
    FETCH NEXT FROM index_cursor INTO @sql;
    
    WHILE @@FETCH_STATUS = 0
    BEGIN
        EXEC sp_executesql @sql;
        FETCH NEXT FROM index_cursor INTO @sql;
    END;
    
    CLOSE index_cursor;
    DEALLOCATE index_cursor;
END;
```

### MongoDB Optimization
```javascript
// Compound indexes for complex queries
db.products.createIndex({ 
    "category.id": 1, 
    "brand.id": 1, 
    "pricing.salePrice": 1,
    "inventory.stockQuantity": 1 
});

// Partial indexes for active products only
db.products.createIndex(
    { "name": "text" },
    { partialFilterExpression: { "isActive": true } }
);

// TTL index for temporary data
db.sessions.createIndex(
    { "expiresAt": 1 },
    { expireAfterSeconds: 0 }
);
```
