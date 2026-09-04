const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'United Cleaning Services API',
      description: 'شركة المتحدة لخدمات النظافة — Production REST API',
      version: '1.0.0',
      contact: {
        name: 'United Cleaning',
        email: 'support@unitedcleaning.com',
      },
    },
    servers: [
      { url: 'http://localhost:5000/api/v1', description: 'Development' },
      { url: 'https://api.unitedcleaning.com/api/v1', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' },
            role: { type: 'string', enum: ['super_admin', 'admin', 'call_center', 'supervisor', 'employee', 'customer'] },
            avatar: { type: 'string' },
            isActive: { type: 'boolean' },
            language: { type: 'string', enum: ['ar', 'en'] },
          },
        },
        Order: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            orderNumber: { type: 'string', example: 'UC-ABC123-0001' },
            status: { type: 'string', enum: ['pending','confirmed','assigned','on_the_way','started','completed','cancelled','refunded'] },
            total: { type: 'number' },
            paymentMethod: { type: 'string', enum: ['cash','card','apple_pay','google_pay','wallet'] },
            scheduledDate: { type: 'string', format: 'date-time' },
          },
        },
        Service: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            name: { type: 'string' },
            nameAr: { type: 'string' },
            serviceType: { type: 'string' },
            basePrice: { type: 'number' },
            isActive: { type: 'boolean' },
          },
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            data: { type: 'array', items: { type: 'object' } },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer' },
                limit: { type: 'integer' },
                total: { type: 'integer' },
                pages: { type: 'integer' },
                hasNext: { type: 'boolean' },
                hasPrev: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Users', description: 'User management' },
      { name: 'Orders', description: 'Order management' },
      { name: 'Services', description: 'Service catalog' },
      { name: 'Employees', description: 'Employee management' },
      { name: 'Coupons', description: 'Coupon management' },
      { name: 'Notifications', description: 'Push & in-app notifications' },
      { name: 'Reports', description: 'Analytics & reports' },
      { name: 'Wallet', description: 'Wallet & transactions' },
      { name: 'Chat', description: 'Real-time messaging' },
      { name: 'Banners', description: 'Marketing banners' },
      { name: 'Settings', description: 'System settings & pricing' },
    ],
  },
  apis: ['./src/routes/*.js', './src/controllers/*.js'],
};

module.exports = swaggerJsdoc(options);
