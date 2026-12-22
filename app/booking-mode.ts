// Booksy remains the sole live calendar until the owner authorizes a data migration.
export const isPreview = process.env.NEXT_PUBLIC_STAGING === "true";
export const nativeBookingEnabled =
  isPreview || process.env.NEXT_PUBLIC_NATIVE_BOOKINGS === "true";
export const booksyUrl =
  "https://booksy.com/en-ca/23783_studio-6ix_barbershop_869734_caledon";
