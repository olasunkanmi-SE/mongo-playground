# .NET Core Code Examples

## 1. Product Search API

### Controller Implementation
```csharp
[ApiController]
[Route("api/[controller]")]
public class ProductSearchController : ControllerBase
{
    private readonly IProductSearchService _searchService;
    private readonly ILogger<ProductSearchController> _logger;

    public ProductSearchController(
        IProductSearchService searchService,
        ILogger<ProductSearchController> logger)
    {
        _searchService = searchService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<Product>>> Search(
        [FromQuery] ProductSearchRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var result = await _searchService.SearchAsync(request, cancellationToken);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error searching products with query: {Query}", request.Query);
            return StatusCode(500, "An error occurred while searching products");
        }
    }
}
```

### Service Implementation
```csharp
public class ProductSearchService : IProductSearchService
{
    private readonly IProductRepository _repository;
    private readonly IDistributedCache _cache;
    private readonly ElasticClient _elasticClient;

    public async Task<PagedResult<Product>> SearchAsync(
        ProductSearchRequest request, 
        CancellationToken cancellationToken)
    {
        var cacheKey = GenerateCacheKey(request);
        var cachedResult = await _cache.GetStringAsync(cacheKey, cancellationToken);
        
        if (cachedResult != null)
        {
            return JsonSerializer.Deserialize<PagedResult<Product>>(cachedResult);
        }

        var searchResponse = await _elasticClient.SearchAsync<Product>(s => s
            .Index("products")
            .Query(q => BuildQuery(request))
            .Sort(sort => BuildSort(request))
            .From(request.Offset)
            .Size(request.PageSize), cancellationToken);

        var result = new PagedResult<Product>
        {
            Items = searchResponse.Documents.ToList(),
            TotalCount = searchResponse.Total,
            PageSize = request.PageSize,
            Offset = request.Offset
        };

        await _cache.SetStringAsync(cacheKey, JsonSerializer.Serialize(result), 
            new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5)
            }, cancellationToken);

        return result;
    }
}
```

## 2. Order Processing Service

### Order Service with Event Publishing
```csharp
public class OrderService : IOrderService
{
    private readonly IOrderRepository _orderRepository;
    private readonly IEventPublisher _eventPublisher;
    private readonly IPaymentService _paymentService;
    private readonly IInventoryService _inventoryService;

    public async Task<OrderResult> ProcessOrderAsync(CreateOrderRequest request)
    {
        using var transaction = await _orderRepository.BeginTransactionAsync();
        
        try
        {
            // Validate order
            var validationResult = await ValidateOrderAsync(request);
            if (!validationResult.IsValid)
            {
                return OrderResult.Failed(validationResult.Errors);
            }

            // Reserve inventory
            var reservationResult = await _inventoryService.ReserveItemsAsync(request.Items);
            if (!reservationResult.Success)
            {
                return OrderResult.Failed("Insufficient inventory");
            }

            // Create order
            var order = new Order
            {
                Id = Guid.NewGuid(),
                CustomerId = request.CustomerId,
                Items = request.Items.Select(MapToOrderItem).ToList(),
                Status = OrderStatus.Pending,
                CreatedAt = DateTimeOffset.UtcNow
            };

            await _orderRepository.AddAsync(order);

            // Publish order created event
            await _eventPublisher.PublishAsync(new OrderCreatedEvent
            {
                OrderId = order.Id,
                CustomerId = order.CustomerId,
                Items = order.Items,
                Timestamp = DateTimeOffset.UtcNow
            });

            await transaction.CommitAsync();
            
            // Process payment asynchronously
            _ = Task.Run(async () => await ProcessPaymentAsync(order.Id));

            return OrderResult.Success(order.Id);
        }
        catch (Exception ex)
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
}
```

## 3. Repository Pattern with Entity Framework

### Generic Repository
```csharp
public class Repository<T> : IRepository<T> where T : class
{
    protected readonly DbContext _context;
    protected readonly DbSet<T> _dbSet;

    public Repository(DbContext context)
    {
        _context = context;
        _dbSet = context.Set<T>();
    }

    public async Task<T> GetByIdAsync(int id)
    {
        return await _dbSet.FindAsync(id);
    }

    public async Task<IEnumerable<T>> GetAllAsync()
    {
        return await _dbSet.ToListAsync();
    }

    public async Task<IEnumerable<T>> FindAsync(Expression<Func<T, bool>> predicate)
    {
        return await _dbSet.Where(predicate).ToListAsync();
    }

    public async Task AddAsync(T entity)
    {
        await _dbSet.AddAsync(entity);
        await _context.SaveChangesAsync();
    }

    public async Task UpdateAsync(T entity)
    {
        _dbSet.Update(entity);
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(T entity)
    {
        _dbSet.Remove(entity);
        await _context.SaveChangesAsync();
    }
}
```

## 4. Background Services

### Order Processing Background Service
```csharp
public class OrderProcessingService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<OrderProcessingService> _logger;

    public OrderProcessingService(
        IServiceProvider serviceProvider,
        ILogger<OrderProcessingService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var orderService = scope.ServiceProvider.GetRequiredService<IOrderService>();
                var messageQueue = scope.ServiceProvider.GetRequiredService<IMessageQueue>();

                var pendingOrders = await messageQueue.DequeueAsync<OrderMessage>(
                    "order-processing", stoppingToken);

                foreach (var orderMessage in pendingOrders)
                {
                    await ProcessOrderMessage(orderService, orderMessage);
                }

                await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in order processing service");
                await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
            }
        }
    }
}
```

## 5. Custom Middleware

### Error Handling Middleware
```csharp
public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;

    public ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "An unhandled exception occurred");
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";
        
        var response = context.Response;
        var errorResponse = new ErrorResponse();

        switch (exception)
        {
            case ValidationException:
                response.StatusCode = 400;
                errorResponse.Message = exception.Message;
                break;
            case NotFoundException:
                response.StatusCode = 404;
                errorResponse.Message = "Resource not found";
                break;
            default:
                response.StatusCode = 500;
                errorResponse.Message = "An internal server error occurred";
                break;
        }

        var jsonResponse = JsonSerializer.Serialize(errorResponse);
        await response.WriteAsync(jsonResponse);
    }
}
```

## 6. Configuration and Dependency Injection

### Startup Configuration
```csharp
public class Startup
{
    public void ConfigureServices(IServiceCollection services)
    {
        // Database
        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseSqlServer(Configuration.GetConnectionString("DefaultConnection")));

        // Redis Cache
        services.AddStackExchangeRedisCache(options =>
        {
            options.Configuration = Configuration.GetConnectionString("Redis");
        });

        // ElasticSearch
        services.AddSingleton<ElasticClient>(provider =>
        {
            var settings = new ConnectionSettings(new Uri(Configuration["ElasticSearch:Uri"]))
                .DefaultIndex("products");
            return new ElasticClient(settings);
        });

        // Services
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<IOrderService, OrderService>();
        services.AddScoped<IProductRepository, ProductRepository>();
        
        // Background Services
        services.AddHostedService<OrderProcessingService>();

        // Health Checks
        services.AddHealthChecks()
            .AddDbContextCheck<ApplicationDbContext>()
            .AddRedis(Configuration.GetConnectionString("Redis"))
            .AddElasticsearch(Configuration["ElasticSearch:Uri"]);
    }

    public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
    {
        if (env.IsDevelopment())
        {
            app.UseDeveloperExceptionPage();
        }
        else
        {
            app.UseMiddleware<ErrorHandlingMiddleware>();
        }

        app.UseHealthChecks("/health");
        app.UseRouting();
        app.UseAuthentication();
        app.UseAuthorization();
        app.UseEndpoints(endpoints =>
        {
            endpoints.MapControllers();
        });
    }
}
```
