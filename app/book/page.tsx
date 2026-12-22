import { redirect } from "next/navigation";
import { nativeBookingEnabled, booksyUrl } from "../booking-mode";
import Home from "../page";

export default function BookPage() {
  if (!nativeBookingEnabled) redirect(booksyUrl);
  return <Home />;
}
