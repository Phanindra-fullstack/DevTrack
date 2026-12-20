const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');

const { env } = require('./config/env');
const apiRoutes = require('./routes');
const notFoundMiddleware = require('./middleware/notFound.middleware');
const errorMiddleware = require('./middleware/error.middleware');

const app = express();

// Security HTTP headers
app.use(helmet());

// CORS configured strictly for our React frontend origin
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Parse incoming JSON, form bodies, and cookies
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Strip MongoDB operators ($ and .) from incoming payloads to prevent NoSQL injection
app.use(mongoSanitize());

// HTTP request logging during development
if (!env.isTest && !env.isProduction) {
  app.use(morgan('dev'));
}

// Mount all REST API endpoints under /api
app.use('/api', apiRoutes);

// 404 & centralized error handlers (must come after all routes)
app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
