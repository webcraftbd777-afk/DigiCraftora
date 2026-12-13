import type { Metadata } from "next";
import { BookingForm } from "@/components/BookingForm";
export const metadata: Metadata = { title: "Book an Appointment" };
export default function BookPage() { return <BookingForm />; }
