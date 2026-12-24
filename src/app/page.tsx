import { redirect } from "next/navigation";
import { restaurantes } from "@/lib/cardapio";

export default function Inicio() {
  redirect(`/${restaurantes[0].slug}`);
}
