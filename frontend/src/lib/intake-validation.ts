import { BusinessIntake, SupportedCategory } from "./types";

export interface IntakeValidationResult {
  valid: boolean;
  fieldErrors: Record<string, string>;
}

export function validateIntake(
  intake: BusinessIntake,
  category?: SupportedCategory | null
): IntakeValidationResult {
  const fieldErrors: Record<string, string> = {};

  if (!intake.businessName || intake.businessName.trim().length < 2) {
    fieldErrors.businessName = "Business name must be at least 2 characters.";
  }
  if (!intake.description || intake.description.trim().length < 10) {
    fieldErrors.description = "Please provide a short description (at least 10 characters).";
  }
  if (!intake.phone || intake.phone.trim().length < 6) {
    fieldErrors.phone = "A valid contact phone number is required.";
  }
  if (!intake.address || intake.address.trim().length < 3) {
    fieldErrors.address = "Address or service area is required.";
  }
  if (!intake.rightsConfirmed) {
    fieldErrors.rightsConfirmed = "You must confirm you own the rights to the uploaded facts and images.";
  }

  if (category === "restaurant") {
    if (!intake.hours?.trim()) {
      fieldErrors.hours = "Opening hours are required for restaurants.";
    }
    const validItems = (intake.menuItems ?? []).filter((m) => m.name.trim() && m.price.trim());
    if (validItems.length < 5) {
      fieldErrors.menuItems = "Restaurants require at least 5 menu items with name and price.";
    }
  } else if (category === "salon") {
    if (!intake.hours?.trim()) {
      fieldErrors.hours = "Opening hours are required for salons.";
    }
    const validServices = (intake.services ?? []).filter((s) => s.name.trim() && s.price.trim());
    if (validServices.length < 3) {
      fieldErrors.services = "Salons require at least 3 services with duration and price.";
    }
  } else if (category === "education") {
    if (!intake.subjects?.trim()) {
      fieldErrors.subjects = "At least one subject is required.";
    }
    if (!intake.levels?.trim()) {
      fieldErrors.levels = "Student levels or grade range is required.";
    }
    if (!intake.mode) {
      fieldErrors.mode = "Please select online, offline, or hybrid mode.";
    }
  } else if (category === "cleaning") {
    if (!intake.serviceAreas?.trim()) {
      fieldErrors.serviceAreas = "Service areas are required for cleaning businesses.";
    }
    const validServices = (intake.services ?? []).filter((s) => s.name.trim());
    if (validServices.length < 3) {
      fieldErrors.services = "Cleaning businesses require at least 3 services.";
    }
  } else if (category === "photography") {
    if (!intake.eventTypes?.trim()) {
      fieldErrors.eventTypes = "Event types (e.g., Weddings, Portraits) are required.";
    }
    const validPackages = (intake.packages ?? []).filter((p) => p.name.trim());
    if (!intake.quoteOnRequest && validPackages.length < 2) {
      fieldErrors.packages = "Photography requires at least 2 packages or quote-on-request mode.";
    }
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
  };
}
