const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const { corsOrigin, nodeEnv } = require('./config/env');
const swaggerDoc = require('./docs/openapi');
const routes = require('./routes');
const sanitize = require('./middlewares/sanitize');
const { apiLimiter } = require('./middlewares/rateLimiter');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.set('trust proxy', 1); // Railway runs behind a proxy

app.use(helmet());
app.use(cors({ origin: corsOrigin === '*' ? '*' : corsOrigin.split(',') }));
app.use(express.json({ limit: '10kb' }));
app.use(sanitize);
if (nodeEnv !== 'test') app.use(morgan('dev'));

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Todo API', docs: '/api-docs', baseUrl: '/api/v1' });
});

app.use('/api-docs', helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(swaggerDoc));
app.use('/api/v1', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
