/**
 * Contact Form Validation Utilities
 * ==================================
 * Shared validation rules for the contact form fields.
 * Used client-side in contact.astro and reusable in API endpoints.
 */

export const CASE_TYPES = [
  "Civil Matter",
  "Criminal Matter",
  "Corporate/Business",
  "Family Law",
  "Property Dispute",
  "Consumer Complaint",
  "Cyber Crime",
  "Other",
] as const;

export const GENDER_OPTIONS = ["Male", "Female", "Other"] as const;
export const PENDING_OPTIONS = ["Yes", "No"] as const;

export interface ContactFormValues {
  name: string;
  phone: string;
  email: string;
  age: string;
  gender: string;
  occupation: string;
  address: string;
  is_pending: string;
  court: string;
  case_no: string;
  stage: string;
  "case-type": string;
  message: string;
  consent: boolean;
  website?: string; // Honeypot field
}

export type ContactFieldName = keyof Omit<ContactFormValues, "website">;

export type ValidationErrors = Partial<Record<ContactFieldName, string>>;

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;

const FAKE_PHONE_SEQUENCES = new Set([
  "0123456789",
  "1234567890",
  "9876543210",
  "0987654321",
]);

function countLetters(value: string): number {
  return (value.match(/\p{L}/gu) || []).length;
}

function hasRepeatedChars(value: string, threshold: number): boolean {
  const regex = new RegExp(`(.)\\1{${threshold - 1},}`, "u");
  return regex.test(value);
}

/**
 * Validates a single contact form field.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateContactField(
  field: ContactFieldName,
  rawValue: string | boolean,
  allValues?: Partial<ContactFormValues>
): string | null {
  if (field === "consent") {
    return rawValue === true
      ? null
      : "Please agree to the Privacy Policy and consent to being contacted.";
  }

  const value = typeof rawValue === "string" ? rawValue.trim() : "";

  switch (field) {
    case "name": {
      if (!value) {
        return "Full name is required.";
      }
      if (value.length < 2) {
        return "Full name must be at least 2 characters.";
      }
      if (value.length > 100) {
        return "Full name cannot exceed 100 characters.";
      }
      if (!/^[\p{L}\s.'-]+$/u.test(value)) {
        return "Full name can only contain letters, spaces, dots, hyphens, or apostrophes.";
      }
      if (countLetters(value) < 2) {
        return "Please enter a valid full name.";
      }
      if (hasRepeatedChars(value.replace(/\s+/g, ""), 5)) {
        return "Please enter your real name.";
      }
      return null;
    }

    case "phone": {
      if (!value) {
        return "Phone number is required.";
      }
      if (!/^[+\d\s\-()]+$/.test(value)) {
        return "Phone number can only contain digits, spaces, +, -, and parentheses.";
      }

      const compact = value.replace(/[\s\-()]/g, "");
      if (compact.indexOf("+") > 0 || (compact.match(/\+/g) || []).length > 1) {
        return "Please enter a valid phone number (e.g. +91 98XXXXXXXX).";
      }

      const digits = compact.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) {
        return "Please enter a valid 10-digit mobile number or international number.";
      }

      if (/^(\d)\1+$/.test(digits)) {
        return "Please enter a valid phone number.";
      }

      const lastTen = digits.slice(-10);
      if (FAKE_PHONE_SEQUENCES.has(lastTen) || /^(\d)\1+$/.test(lastTen)) {
        return "Please enter a genuine phone number.";
      }

      if (compact.startsWith("+91")) {
        if (!/^91[2-9]\d{9}$/.test(digits)) {
          return "Enter a valid 10-digit Indian phone number after +91.";
        }
      } else if (compact.startsWith("+")) {
        if (!/^[1-9]\d{7,14}$/.test(digits)) {
          return "Enter a valid international phone number (8 to 15 digits).";
        }
      } else if (digits.length === 12 && digits.startsWith("91")) {
        if (!/^91[2-9]\d{9}$/.test(digits)) {
          return "Enter a valid 10-digit Indian phone number.";
        }
      } else if (digits.length === 11 && digits.startsWith("0")) {
        if (!/^0[2-9]\d{9}$/.test(digits)) {
          return "Enter a valid STD/landline or mobile number.";
        }
      } else if (digits.length === 10) {
        if (!/^[6-9]\d{9}$/.test(digits)) {
          return "Enter a valid 10-digit mobile number starting with 6–9 (or include STD/country code).";
        }
      } else {
        return "Enter a valid 10-digit mobile number (e.g. +91 98XXXXXXXX).";
      }

      return null;
    }

    case "email": {
      if (!value) {
        return null;
      }
      if (value.length > 254) {
        return "Email address is too long.";
      }
      if (value.includes("..") || !EMAIL_REGEX.test(value)) {
        return "Please enter a valid email address (e.g. name@example.com).";
      }
      return null;
    }

    case "age": {
      if (!value) {
        return null;
      }
      if (!/^\d+$/.test(value)) {
        return "Age must be a whole number.";
      }
      const ageNum = Number(value);
      if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
        return "Please enter a valid age between 1 and 120.";
      }
      return null;
    }

    case "gender": {
      if (!value) {
        return null;
      }
      if (!(GENDER_OPTIONS as readonly string[]).includes(value)) {
        return "Please select a valid gender option.";
      }
      return null;
    }

    case "occupation": {
      if (!value) {
        return null;
      }
      if (value.length < 2) {
        return "Occupation must be at least 2 characters.";
      }
      if (value.length > 100) {
        return "Occupation cannot exceed 100 characters.";
      }
      if (!/^[\p{L}\d\s.,\-/&()']+$/u.test(value) || countLetters(value) < 2) {
        return "Please enter a valid occupation.";
      }
      return null;
    }

    case "address": {
      if (!value) {
        return null;
      }
      if (value.length < 5) {
        return "Address must be at least 5 characters.";
      }
      if (value.length > 500) {
        return "Address cannot exceed 500 characters.";
      }
      if (countLetters(value) < 3) {
        return "Please enter a valid address.";
      }
      return null;
    }

    case "is_pending": {
      if (!value) {
        return null;
      }
      if (!(PENDING_OPTIONS as readonly string[]).includes(value)) {
        return "Please select a valid option.";
      }
      return null;
    }

    case "court": {
      const isPending = (allValues?.is_pending || "").trim() === "Yes";
      if (!value) {
        return isPending
          ? "Please mention the court or authority where the matter is pending."
          : null;
      }
      if (value.length < 2) {
        return "Court/Forum name must be at least 2 characters.";
      }
      if (value.length > 150) {
        return "Court/Forum name cannot exceed 150 characters.";
      }
      if (countLetters(value) < 2) {
        return "Please enter a valid court or forum name.";
      }
      return null;
    }

    case "case_no": {
      if (!value) {
        return null;
      }
      if (value.length < 2) {
        return "Case No. / Year must be at least 2 characters.";
      }
      if (value.length > 80) {
        return "Case No. / Year cannot exceed 80 characters.";
      }
      if (!/^[a-zA-Z0-9\s/.\-(),]+$/.test(value) || !/[a-zA-Z0-9]/.test(value)) {
        return "Please enter a valid Case No. / Year (e.g. WP 1234/2025).";
      }
      return null;
    }

    case "stage": {
      if (!value) {
        return null;
      }
      if (value.length < 2) {
        return "Stage / Next Date must be at least 2 characters.";
      }
      if (value.length > 150) {
        return "Stage / Next Date cannot exceed 150 characters.";
      }
      if (!/[a-zA-Z0-9]/.test(value)) {
        return "Please enter a valid stage or date.";
      }
      return null;
    }

    case "case-type": {
      if (!value) {
        return "Please select a case type.";
      }
      if (!(CASE_TYPES as readonly string[]).includes(value)) {
        return "Please select a valid case type from the list.";
      }
      return null;
    }

    case "message": {
      if (!value) {
        return "Brief description of your legal matter is required.";
      }
      if (value.length < 15) {
        return `Please provide at least 15 characters describing your matter (${value.length}/15).`;
      }
      if (value.length > 2000) {
        return "Description cannot exceed 2000 characters.";
      }
      if (countLetters(value) < 5) {
        return "Please enter a meaningful description of your legal matter.";
      }
      if (hasRepeatedChars(value.replace(/\s+/g, ""), 10)) {
        return "Please enter a genuine description of your legal matter.";
      }
      return null;
    }
  }
}

/**
 * Validates the entire contact form and returns field errors plus validity status.
 */
export function validateContactForm(values: ContactFormValues): {
  isValid: boolean;
  isSpam: boolean;
  errors: ValidationErrors;
} {
  if (values.website && values.website.trim().length > 0) {
    return { isValid: false, isSpam: true, errors: {} };
  }

  const fields: ContactFieldName[] = [
    "name",
    "phone",
    "email",
    "age",
    "gender",
    "occupation",
    "address",
    "is_pending",
    "court",
    "case_no",
    "stage",
    "case-type",
    "message",
    "consent",
  ];

  const errors: ValidationErrors = {};

  for (const field of fields) {
    const error = validateContactField(field, values[field], values);
    if (error) {
      errors[field] = error;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    isSpam: false,
    errors,
  };
}
