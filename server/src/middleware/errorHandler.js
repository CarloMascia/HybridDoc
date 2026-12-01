import multer from "multer";

export function errorHandler(error, _req, res, _next) {
  console.error(error);

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({
        error: "File troppo grande."
      });
    }

    return res.status(400).json({
      error: "Errore durante il caricamento del file."
    });
  }

  if (error?.name === "ValidationError") {
    return res.status(400).json({
      error: "Dati non validi."
    });
  }

  if (error?.code === 11000) {
    return res.status(409).json({
      error: "Esiste già una risorsa con gli stessi dati."
    });
  }

  const message =
    typeof error?.message === "string" ? error.message.toLowerCase() : "";

  const blockchainUnavailable =
    error?.code === "ENOTFOUND" ||
    error?.code === "ECONNREFUSED" ||
    error?.code === "NETWORK_ERROR" ||
    message.includes("enotfound") ||
    message.includes("econnrefused") ||
    message.includes("could not detect network") ||
    message.includes("failed to connect") ||
    message.includes("network error");

  if (blockchainUnavailable) {
    return res.status(503).json({
      error:
        "Blockchain non disponibile. Riprova quando il servizio sarà nuovamente attivo."
    });
  }

  const status =
    Number.isInteger(error?.status) &&
    error.status >= 400 &&
    error.status <= 599
      ? error.status
      : 500;

  return res.status(status).json({
    error: status === 500 ? "Errore interno del server." : error.message
  });
}
