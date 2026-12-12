const TRANSIENT_NETWORK_CODES = new Set([
  "ECONNABORTED",
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
]);

export const registerProcessGuards = (gracefulShutdown = null) => {
  process.on("uncaughtException", (err) => {
    if (TRANSIENT_NETWORK_CODES.has(err.code)) {
      console.warn(`Transient network socket reset ignored (${err.code}):`, err.message);
      return;
    }
    console.error("Fatal Uncaught Exception:", err);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Promise Rejection:", reason);
    if (gracefulShutdown) {
      gracefulShutdown("UNHANDLED_REJECTION");
    } else {
      process.exit(1);
    }
  });
};

export const configureServerLifecycle = (server, onShutdown = null) => {
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 30000;

  let isShuttingDown = false;

  const shutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`${signal} received. Closing HTTP server...`);

    const forceExit = setTimeout(() => {
      console.error("Force exiting after timeout.");
      process.exit(1);
    }, 5000);
    forceExit.unref();

    server.close(async () => {
      try {
        if (onShutdown) {
          await onShutdown();
        }
        console.log("Server shut down cleanly.");
        process.exit(0);
      } catch (err) {
        console.error("Error during shutdown:", err);
        process.exit(1);
      }
    });

    server.closeIdleConnections?.();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  return shutdown;
};
