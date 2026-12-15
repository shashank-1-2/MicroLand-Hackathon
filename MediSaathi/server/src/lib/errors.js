export class AppError extends Error {
  /**
   * @param {string} code machine-readable code, e.g. 'NOT_FOUND'
   * @param {number} status HTTP status
   * @param {string} [message] safe, user-facing message
   * @param {unknown} [details]
   */
  constructor(code, status = 400, message = code, details) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}
