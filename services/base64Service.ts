export const Base64Service = {

  /**
   * Checks if the input string is a valid base64-encoded string.
   * Validation rules:
   * - input is not null or undefined
   * - input length is greater than 100 characters
   * - input matches base64 format (with or without image data URI prefix)
   */
  isValid: (input?: string | null): boolean => {
    if (!input) return false;
    if (input.length <= 100) return false;

    const base64String = input.startsWith("data:image/")
        ? input.substring(input.indexOf("base64,") + 7)
        : input;

    const base64Regex = /^[A-Za-z0-9+/]+={0,2}$/;

    return base64Regex.test(base64String);
  }
};
