import type { Metadata } from "next";
import { Checkout } from "@/components/checkout/checkout";

export const metadata: Metadata = {
  title: "Enviar pedido · Alba Step",
  robots: { index: false, follow: false },
};

export default function PaginaCheckout() {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-12 pt-8 sm:px-12 sm:pt-12">
      <Checkout />
    </main>
  );
}
