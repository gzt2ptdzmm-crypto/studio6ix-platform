import { redirect } from "next/navigation";
import { booksyUrl } from "../booking-mode";

export default function BookPage() {
  redirect(booksyUrl);
}
