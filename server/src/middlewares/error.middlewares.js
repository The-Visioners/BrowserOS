
import { HTTP_STATUS } from "../utils/constants.js";

const errorMiddleware = (err, req, res, next) => {
  try {
    let error = { ...err };
    error.message = err.message;

    console.error("ERROR:", err);

    if (err.name === "CastError") {
      error = new Error(`Invalid ${err.path}: ${err.value}`);
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
    }

    if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0];
      const value = err.keyValue?.[field];

      error = new Error(
        field ? `${field} '${value}' already exists` : "Duplicate field value"
      );
      error.statusCode = HTTP_STATUS.CONFLICT;
    }

    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors || {}).map(
        (item) => item.message
      );

      error = new Error(messages.join(", ") || "Validation failed");
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
    }

    if (err.name === "VersionError") {
      error = new Error("Document was modified by another operation");
      error.statusCode = HTTP_STATUS.CONFLICT;
    }

    if (err.name === "JsonWebTokenError") {
      error = new Error("Invalid authentication token");
      error.statusCode = HTTP_STATUS.UNAUTHORIZED;
    }

    if (err.name === "TokenExpiredError") {
      error = new Error("Authentication token has expired");
      error.statusCode = HTTP_STATUS.UNAUTHORIZED;
    }

    if (err.name === "MulterError") {
      const multerMessages = {
        LIMIT_FILE_SIZE: "File size exceeds the allowed limit",
        LIMIT_FILE_COUNT: "Too many files uploaded",
        LIMIT_FIELD_COUNT: "Too many fields submitted",
        LIMIT_FIELD_KEY: "Field name is too long",
        LIMIT_FIELD_VALUE: "Field value is too long",
        LIMIT_UNEXPECTED_FILE: "Unexpected file field",
        LIMIT_PART_COUNT: "Too many multipart parts"
      };

      error = new Error(
        multerMessages[err.code] || "File upload failed"
      );
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
    }

    if (
      err.type === "entity.parse.failed" ||
      (err instanceof SyntaxError && err.status === 400 && "body" in err)
    ) {
      error = new Error("Invalid JSON request body");
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
    }

    if (err.type === "entity.too.large") {
      error = new Error("Request payload is too large");
      error.statusCode = 413;
    }

    if (err.type === "encoding.unsupported") {
      error = new Error("Unsupported content encoding");
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
    }

    if (err.type === "request.size.invalid") {
      error = new Error("Invalid request size");
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
    }

    const statusMap = {
      400: HTTP_STATUS.BAD_REQUEST,
      401: HTTP_STATUS.UNAUTHORIZED,
      403: HTTP_STATUS.FORBIDDEN,
      404: HTTP_STATUS.NOT_FOUND,
      409: HTTP_STATUS.CONFLICT,
      422: HTTP_STATUS.UNPROCESSABLE_ENTITY,
      429: HTTP_STATUS.TOO_MANY_REQUESTS,
      500: HTTP_STATUS.INTERNAL_SERVER_ERROR
    };

    const statusCode =
      error.statusCode ||
      err.statusCode ||
      err.status ||
      HTTP_STATUS.INTERNAL_SERVER_ERROR;

    const finalStatusCode = statusMap[statusCode]
      ? statusMap[statusCode]
      : HTTP_STATUS.INTERNAL_SERVER_ERROR;

    const isProduction = process.env.NODE_ENV === "production";

    const message =
      isProduction && finalStatusCode === HTTP_STATUS.INTERNAL_SERVER_ERROR
        ? "Internal Server Error"
        : error.message || "Something went wrong";

    if (res.headersSent) {
      return next(err);
    }

    return res.status(finalStatusCode).json({
      success: false,
      statusCode: finalStatusCode,
      message,
      ...(isProduction
        ? {}
        : {
            stack: err.stack,
            error: err.name
          })
    });

  } catch (error) {
    if (res.headersSent) {
      return next(error);
    }

    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      message: "Internal Server Error"
    });
  }
};

export default errorMiddleware;
