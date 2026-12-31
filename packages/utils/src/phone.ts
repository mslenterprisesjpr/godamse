const NON_DIGITS_REGEX = /\D/gu;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/u;

export const normalizeIndianPhone = (value: string): string => {
	const digits = value.replace(NON_DIGITS_REGEX, "");
	if (digits.length === 12 && digits.startsWith("91")) {
		return digits.slice(2);
	}
	if (digits.length === 11 && digits.startsWith("0")) {
		return digits.slice(1);
	}
	return digits;
};

export const isValidIndianPhone = (value: string): boolean =>
	INDIAN_MOBILE_REGEX.test(normalizeIndianPhone(value));
