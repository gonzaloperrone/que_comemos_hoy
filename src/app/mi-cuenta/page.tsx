import { redirect } from "next/navigation";

export default function MyAccountPage() {
  redirect("/cuenta?seccion=opciones");
}
