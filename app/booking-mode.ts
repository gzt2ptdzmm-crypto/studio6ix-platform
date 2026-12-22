// The customer-facing preview uses the shop's real Booksy calendar.
// The separate owner dashboard retains its isolated test calendar.
export const isPreview = process.env.NEXT_PUBLIC_STAGING === "true";
export const nativeBookingEnabled: boolean = false;
export const booksyUrl =
  "https://booksy.com/en-ca/23783_studio-6ix_barbershop_869734_caledon";
