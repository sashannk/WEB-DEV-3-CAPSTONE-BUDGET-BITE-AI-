class ApiError extends Error {
  constructor(statusCode, message, { code, errors } = {}) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(msg, opts) { return new ApiError(400, msg, opts); }
  static unauthorized(msg = 'Not authenticated', opts) { return new ApiError(401, msg, opts); }
  static forbidden(msg = 'You do not have permission to do this', opts) { return new ApiError(403, msg, opts); }
  static notFound(msg = 'Resource not found', opts) { return new ApiError(404, msg, opts); }
  static conflict(msg, opts) { return new ApiError(409, msg, opts); }
  static unprocessable(msg, opts) { return new ApiError(422, msg, opts); }
}

module.exports = ApiError;
