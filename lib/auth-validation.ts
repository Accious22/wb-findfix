/**
 * Login and registration rules (FF-11, SEC-05).
 * Shared by the browser, for instant messages, and by the server actions, which check again
 * because anything sent from the browser can be changed.
 */

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export type LoginField = "email" | "password";
export type RegisterField = "firstName" | "lastName" | "email" | "phone" | "password" | "terms";

export type LoginInput = { email: string; password: string };
export type RegisterInput = {
  accountType: "customer" | "technician";
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  terms: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Philippine mobile numbers: 09XXXXXXXXX or +639XXXXXXXXX (spaces and dashes allowed).
const PH_MOBILE_PATTERN = /^(?:\+63|0)9\d{9}$/;
// Phone keyboards type a curly apostrophe (’), as in D’Angelo.
const NAME_PATTERN = /^[\p{L}][\p{L}\p{M} .'’-]*$/u;

export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export function readLoginForm(formData: FormData): LoginInput {
  return { email: text(formData, "email").trim().toLowerCase(), password: text(formData, "password") };
}

export function readRegisterForm(formData: FormData): RegisterInput {
  return {
    accountType: text(formData, "accountType") === "technician" ? "technician" : "customer",
    firstName: text(formData, "firstName").trim(),
    lastName: text(formData, "lastName").trim(),
    email: text(formData, "email").trim().toLowerCase(),
    phone: text(formData, "phone").replace(/[\s-]/g, ""),
    password: text(formData, "password"),
    terms: formData.get("terms") === "on",
  };
}

/** True when phone is a valid Philippine mobile number (09XXXXXXXXX or +639XXXXXXXXX, spaces/dashes allowed). */
export function isValidPhone(phone: string): boolean {
  return PH_MOBILE_PATTERN.test(phone.replace(/[\s-]/g, ""));
}

/** 09171234567 and +63 917 123 4567 both become +639171234567. */
export function normalizePhone(phone: string): string {
  const compact = phone.replace(/[\s-]/g, "");
  return compact.startsWith("0") ? `+63${compact.slice(1)}` : compact;
}

function emailError(email: string): string | undefined {
  if (!email) return "Enter your email.";
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return "Enter a valid email, like you@email.com.";
  return undefined;
}

function nameError(value: string, label: string): string | undefined {
  if (!value) return `Enter your ${label}.`;
  if (value.length > 60) return `Keep your ${label} under 60 characters.`;
  if (!NAME_PATTERN.test(value)) return `Use letters only in your ${label}.`;
  return undefined;
}

export function validateLogin(input: LoginInput): FieldErrors<LoginField> {
  const errors: FieldErrors<LoginField> = {};
  const email = emailError(input.email);
  if (email) errors.email = email;
  if (!input.password) errors.password = "Enter your password.";
  return errors;
}

export function validateRegister(input: RegisterInput): FieldErrors<RegisterField> {
  const errors: FieldErrors<RegisterField> = {};
  const firstName = nameError(input.firstName, "first name");
  if (firstName) errors.firstName = firstName;
  const lastName = nameError(input.lastName, "last name");
  if (lastName) errors.lastName = lastName;
  const email = emailError(input.email);
  if (email) errors.email = email;

  if (!input.phone) errors.phone = "Enter your mobile number.";
  else if (!isValidPhone(input.phone)) errors.phone = "Enter a mobile number like 0917 123 4567.";

  if (input.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (input.password.length > PASSWORD_MAX_LENGTH) {
    errors.password = `Use at most ${PASSWORD_MAX_LENGTH} characters.`;
  } else if (!/[A-Za-z]/.test(input.password) || !/\d/.test(input.password)) {
    errors.password = "Use at least one letter and one number.";
  }

  if (!input.terms) errors.terms = "Agree to the Terms and Privacy Policy to continue.";
  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}
