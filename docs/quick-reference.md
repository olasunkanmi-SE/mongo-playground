# 🔧 Quick Development Reference

## 🚀 Getting Started Commands

```bash
# Start development server with hot reload
npm run dev

# Run tests
npm test
npm run test:watch
npm run test:coverage

# Code quality
npm run lint
npm run lint:fix

# Build for production
npm run build
npm start
```

## 📡 API Endpoints

### Health Check
```
GET http://localhost:3000/health
```

### Products API
```
GET http://localhost:3000/api/products
GET http://localhost:3000/api/products/search?query=nike&category=shoes
GET http://localhost:3000/api/products/:id
```

### Orders API
```
GET http://localhost:3000/api/orders
POST http://localhost:3000/api/orders
GET http://localhost:3000/api/orders/:id
PUT http://localhost:3000/api/orders/:id/status
```

### Inventory API
```
GET http://localhost:3000/api/inventory
POST http://localhost:3000/api/inventory/reserve
PUT http://localhost:3000/api/inventory/:id
```

## 🗄️ Database Connection

```env
MONGODB_URI=mongodb+srv://extraordinary:9mrswpQP4adJ5e8T@cluster0.clxqg86.mongodb.net/healthapp?retryWrites=true&w=majority&appName=Cluster0
```

## 🧪 Testing Examples

```bash
# Test specific file
npm test -- product.test.ts

# Test with verbose output
npm test -- --verbose

# Test specific pattern
npm test -- --testNamePattern="should search products"
```

## 📝 Git Workflow

```bash
# Check status
git status

# Add and commit changes
git add .
git commit -m "feat: implement product search with filtering"

# Push changes
git push origin main
```

## 🔍 Debugging Tips

### Check logs
```bash
tail -f logs/app.log
```

### MongoDB connection issues
- Verify connection string in `.env`
- Check network connectivity
- Ensure IP whitelist includes your IP

### Performance monitoring
- Use `console.time()` and `console.timeEnd()`
- Check MongoDB slow query logs
- Monitor memory usage with `process.memoryUsage()`

## 📚 Key Files Location

- **Controllers**: `src/controllers/`
- **Services**: `src/services/`
- **Models/Types**: `src/types/`
- **Tests**: `src/__tests__/`
- **Config**: `src/config/`
- **Middleware**: `src/middleware/`
