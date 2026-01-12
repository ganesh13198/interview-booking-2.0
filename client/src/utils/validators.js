export const capitalizeWords = v =>
  v
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .replace(/\b\w/g, c => c.toUpperCase());

export const onlyLetters = v => v.replace(/[^A-Za-z\s]/g, "");

export const onlyDigits = v => v.replace(/\D/g, "");

export const alphaNumericUpper = v =>
  v.replace(/[^A-Za-z0-9]/g, "").toUpperCase();

export const noSpecialChars = v =>
  v.replace(/[^A-Za-z0-9\s,./-]/g, "");
