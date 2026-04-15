const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Smart Mess API',
    version: '3.0.0',
    description: 'REST API for Smart Mess Management System — menus, dishes, QR attendance, voting, and ratings.',
    contact: { name: 'Smart Mess Team' },
  },
  servers: [{ url: `http://localhost:${process.env.PORT || 4000}`, description: 'Local development' }],
  tags: [
    { name: 'Health',    description: 'Service health checks' },
    { name: 'Auth',      description: 'Authentication & token management' },
    { name: 'Users',     description: 'User management' },
    { name: 'Dishes',    description: 'Dish catalogue' },
    { name: 'Menus',     description: 'Daily meal menus' },
    { name: 'QR Scans',  description: 'Meal attendance via QR code' },
    { name: 'Votes',     description: 'Students vote for future dishes' },
    { name: 'Ratings',   description: 'Students rate dishes' },
    { name: 'Stats',     description: 'Dashboard analytics' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          status:  { type: 'string', example: 'error' },
          message: { type: 'string', example: 'Something went wrong' },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          total:   { type: 'integer' },
          page:    { type: 'integer' },
          limit:   { type: 'integer' },
          pages:   { type: 'integer' },
          hasNext: { type: 'boolean' },
          hasPrev: { type: 'boolean' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id:          { type: 'string' },
          username:    { type: 'string' },
          role:        { type: 'string', enum: ['student', 'staff', 'admin'] },
          name:        { type: 'string' },
          email:       { type: 'string' },
          isActive:    { type: 'boolean' },
          lastLoginAt: { type: 'string', format: 'date-time' },
          createdAt:   { type: 'string', format: 'date-time' },
        },
      },
      Dish: {
        type: 'object',
        properties: {
          id:                 { type: 'string' },
          name:               { type: 'string' },
          category:           { type: 'string', enum: ['breakfast', 'main', 'side', 'snack', 'dessert', 'drink'] },
          isVeg:              { type: 'boolean' },
          caloriesPerServing: { type: 'number' },
          description:        { type: 'string' },
          allergens:          { type: 'array', items: { type: 'string' } },
          isActive:           { type: 'boolean' },
          createdAt:          { type: 'string', format: 'date-time' },
        },
      },
      Menu: {
        type: 'object',
        properties: {
          id:        { type: 'string' },
          date:      { type: 'string', format: 'date' },
          mealType:  { type: 'string', enum: ['breakfast', 'lunch', 'snacks', 'dinner'] },
          dishes:    { type: 'array', items: { type: 'object' } },
          finalized: { type: 'boolean' },
          notes:     { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
    responses: {
      Unauthorized: {
        description: 'Missing or invalid access token',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Forbidden: {
        description: 'Insufficient role permissions',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      NotFound: {
        description: 'Resource not found',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Service health check',
        responses: {
          200: {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status:   { type: 'string', example: 'ok' },
                    uptime:   { type: 'number' },
                    db:       { type: 'string', enum: ['connected', 'disconnected'] },
                    memory:   { type: 'object' },
                    timestamp: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', minLength: 3, maxLength: 50 },
                  password: { type: 'string', minLength: 6 },
                  role:     { type: 'string', enum: ['student', 'staff', 'admin'] },
                  name:     { type: 'string' },
                  email:    { type: 'string', format: 'email' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'User created' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
          409: { description: 'Username already taken' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive tokens',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    accessToken:  { type: 'string' },
                    refreshToken: { type: 'string' },
                    user:         { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Revoke the current access token',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Logged out successfully' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Issue a new access token using a refresh token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refreshToken'],
                properties: { refreshToken: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          200: { description: 'New tokens issued' },
          401: { description: 'Invalid or expired refresh token' },
        },
      },
    },
    '/api/auth/change-password': {
      post: {
        tags: ['Auth'],
        summary: 'Change password for the authenticated user',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['currentPassword', 'newPassword'],
                properties: {
                  currentPassword: { type: 'string' },
                  newPassword:     { type: 'string', minLength: 6 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Password changed' },
          400: { description: 'Current password incorrect' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/users/me': {
      get: {
        tags: ['Users'],
        summary: 'Get current user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Current user', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
      patch: {
        tags: ['Users'],
        summary: 'Update current user profile (name, email)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Updated profile' },
          401: { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List all users (admin/staff)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'role',     in: 'query', schema: { type: 'string' } },
          { name: 'isActive', in: 'query', schema: { type: 'boolean' } },
          { name: 'search',   in: 'query', schema: { type: 'string' } },
          { name: 'page',     in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit',    in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          200: { description: 'Paginated user list' },
          401: { $ref: '#/components/responses/Unauthorized' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/api/dishes': {
      get: {
        tags: ['Dishes'],
        summary: 'List dishes (public)',
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'isVeg',    in: 'query', schema: { type: 'boolean' } },
          { name: 'search',   in: 'query', schema: { type: 'string' } },
          { name: 'page',     in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit',    in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Paginated dish list' } },
      },
      post: {
        tags: ['Dishes'],
        summary: 'Create a dish (admin/staff)',
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: 'Dish created' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/api/menus': {
      get: {
        tags: ['Menus'],
        summary: 'List menus',
        responses: { 200: { description: 'Paginated menu list' } },
      },
      post: {
        tags: ['Menus'],
        summary: 'Create a menu (admin/staff)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Menu created' } },
      },
    },
    '/api/menus/today': {
      get: {
        tags: ['Menus'],
        summary: "List today's finalized menus",
        responses: { 200: { description: "Today's menus" } },
      },
    },
    '/api/menus/upcoming': {
      get: {
        tags: ['Menus'],
        summary: 'List finalized menus for the next 7 days',
        responses: { 200: { description: 'Upcoming menus' } },
      },
    },
    '/api/stats': {
      get: {
        tags: ['Stats'],
        summary: 'Dashboard statistics (admin/staff)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Aggregated stats snapshot' },
          403: { $ref: '#/components/responses/Forbidden' },
        },
      },
    },
    '/api/votes/stats': {
      get: {
        tags: ['Votes'],
        summary: 'Vote counts grouped by dish/date/mealType (admin/staff)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Vote stats' } },
      },
    },
    '/api/ratings/stats': {
      get: {
        tags: ['Ratings'],
        summary: 'Rating averages with sentiment breakdown (admin/staff)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Rating stats' } },
      },
    },
  },
};

module.exports = { swaggerSpec };