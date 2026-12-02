import { CartProvider } from "@/components/vitrine/CartContext";
import { CustomerAuthProvider } from "@/components/vitrine/CustomerAuthContext";
import { CustomerLoginModal } from "@/components/vitrine/CustomerLoginModal";
import { CustomerOrdersModal } from "@/components/vitrine/CustomerOrdersModal";

export default async function LojaLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  return (
    <div className="bg-gray-50 text-gray-900 min-h-screen">
      <CustomerAuthProvider slug={resolvedParams.slug}>
        <CartProvider slug={resolvedParams.slug}>
          {children}
          <CustomerLoginModal />
          <CustomerOrdersModal />
        </CartProvider>
      </CustomerAuthProvider>
    </div>
  );
}
