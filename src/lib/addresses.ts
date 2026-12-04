export const NG_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo",
  "Ekiti", "Enugu", "FCT (Abuja)", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;

export type AddressFields = {
  recipient_name: string;
  phone: string;
  extra_phone: string;
  state: string;
  city: string;
  address: string;
};

export type SavedAddress = AddressFields & { id: string; is_default: boolean };

export const blankAddress = (name = "", phone = ""): AddressFields => ({
  recipient_name: name, phone, extra_phone: "", state: "", city: "", address: "",
});

// The text that goes onto an order, so staff and the customer see one clear block.
export function formatAddress(a: AddressFields) {
  return [
    a.recipient_name.trim(),
    a.address.trim(),
    `${a.city.trim()}, ${a.state.trim()}`,
    `Phone: ${a.phone.trim()}${a.extra_phone.trim() ? ` / ${a.extra_phone.trim()}` : ""}`,
  ].join("\n");
}

export function addressProblem(a: AddressFields, validPhone: (v: string) => boolean): string | null {
  if (a.recipient_name.trim().length < 2) return "Enter the name of the person receiving the delivery.";
  if (!validPhone(a.phone.trim())) return "Enter a valid phone number for the delivery.";
  if (a.extra_phone.trim() && !validPhone(a.extra_phone.trim())) return "The additional phone number isn't valid. Fix it or leave it blank.";
  if (!a.state) return "Choose a state.";
  if (a.city.trim().length < 2) return "Enter the city or town.";
  if (a.address.trim().length < 5) return "Enter the street address, including a house number or landmark.";
  return null;
}
