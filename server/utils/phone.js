const normalizeIndianPhone = (value) => {
  if (value === undefined || value === null) return "";
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return "";

  const trimmed = digits.slice(-10);
  if (trimmed.length !== 10) {
    return null;
  }

  return `+91${trimmed}`;
};

const isValidIndianPhone = (value) => {
  if (!value) return false;
  return /^\+91\d{10}$/.test(value);
};

module.exports = {
  normalizeIndianPhone,
  isValidIndianPhone,
};

