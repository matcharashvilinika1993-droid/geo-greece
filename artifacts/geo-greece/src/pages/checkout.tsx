import { useState } from "react";
import { useRoute } from "wouter";
import { useLanguage } from "@/lib/language-context";
import { useGetListing, useCreateOrder, useGetOrders, useReleaseEscrow } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Banknote, CreditCard, ShieldCheck } from "lucide-react";
import { motion } from "framer-motion";
import { BackButton } from "@/components/back-button";

export default function Checkout() {
  const { t } = useLanguage();
  const [, params] = useRoute("/checkout/:listingId");
  const listingId = params?.listingId ? parseInt(params.listingId, 10) : 0;
  
  const { data: listing, isLoading } = useGetListing(listingId, {
    query: { enabled: !!listingId, queryKey: ["/api/listings", listingId] }
  });

  const [selectedMethod, setSelectedMethod] = useState<"cash" | "card" | "escrow">("escrow");
  const [orderPlaced, setOrderPlaced] = useState(false);
  
  const createOrder = useCreateOrder();

  const handlePlaceOrder = () => {
    if (!listing) return;
    createOrder.mutate({
      data: {
        listingId,
        buyerId: 1,
        sellerId: listing.userId,
        totalAmount: listing.price ?? 0,
        paymentMethod: selectedMethod
      }
    }, {
      onSuccess: () => {
        setOrderPlaced(true);
      }
    });
  };

  if (isLoading) return <div className="p-12 text-center text-muted-foreground">Loading...</div>;
  if (!listing) return <div className="p-12 text-center text-muted-foreground">Listing not found</div>;

  if (orderPlaced) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-w-md mx-auto">
          <div className="w-20 h-20 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold mb-4">Order Placed!</h1>
          <p className="text-muted-foreground mb-8">
            {selectedMethod === "escrow" 
              ? "Your funds are now securely held. Once you receive your item, click 'I Received My Item' to release payment to the seller."
              : "Order placed! Contact the seller to arrange the transaction."}
          </p>
          <Button onClick={() => window.location.href = "/"} variant="outline" className="w-full">
            Return Home
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <BackButton className="mb-6" />
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>
        
        {/* Listing Info */}
        <div className="flex gap-6 items-center p-6 bg-card border border-border rounded-2xl mb-8">
          <div className="w-24 h-24 rounded-lg bg-secondary overflow-hidden">
            {listing.imageUrl ? (
              <img src={listing.imageUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-muted"></div>
            )}
          </div>
          <div>
            <h2 className="text-xl font-semibold mb-1">{t(listing.title, listing.titleGe || listing.title)}</h2>
            <div className="text-2xl font-bold text-primary">€{listing.price}</div>
          </div>
        </div>

        <h2 className="text-xl font-semibold mb-4">Select Payment Method</h2>
        
        <div className="space-y-4 mb-8">
          <Card 
            className={`cursor-pointer transition-all ${selectedMethod === 'escrow' ? 'border-primary shadow-[0_0_15px_rgba(212,168,67,0.3)] bg-primary/5' : 'border-border'}`}
            onClick={() => setSelectedMethod('escrow')}
          >
            <CardContent className="p-6 flex gap-4">
              <div className={`p-3 rounded-full h-fit ${selectedMethod === 'escrow' ? 'bg-primary text-black' : 'bg-secondary'}`}>
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-bold text-lg">Secure Escrow via Platform</h3>
                  <span className="text-xs bg-primary text-black px-2 py-0.5 rounded-full font-bold">RECOMMENDED</span>
                </div>
                <div className="text-sm text-primary mb-2">(saitis shuamavlobis - usafrtkho)</div>
                <p className="text-sm text-muted-foreground">Your payment is held securely by GEO GREECE. Funds released to seller only after you confirm receipt.</p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all ${selectedMethod === 'card' ? 'border-primary/50 bg-primary/5' : 'border-border'}`}
            onClick={() => setSelectedMethod('card')}
          >
            <CardContent className="p-6 flex gap-4">
              <div className={`p-3 rounded-full h-fit ${selectedMethod === 'card' ? 'bg-primary text-black' : 'bg-secondary'}`}>
                <CreditCard className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Card Transfer</h3>
                <div className="text-sm text-muted-foreground mb-2">(sabarte angarishsworeba)</div>
                <p className="text-sm text-muted-foreground">Direct peer-to-peer card payment via bank transfer.</p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all ${selectedMethod === 'cash' ? 'border-primary/50 bg-primary/5' : 'border-border'}`}
            onClick={() => setSelectedMethod('cash')}
          >
            <CardContent className="p-6 flex gap-4">
              <div className={`p-3 rounded-full h-fit ${selectedMethod === 'cash' ? 'bg-primary text-black' : 'bg-secondary'}`}>
                <Banknote className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">Cash on Hand</h3>
                <div className="text-sm text-muted-foreground mb-2">(xelze angarishsworeba)</div>
                <p className="text-sm text-muted-foreground">Direct cash transaction. Meet with seller and pay in person.</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Button 
          onClick={handlePlaceOrder} 
          disabled={createOrder.isPending}
          className="w-full h-14 text-lg bg-primary text-black hover:bg-primary/90 shadow-[0_0_20px_rgba(212,168,67,0.3)]"
        >
          {createOrder.isPending ? "Processing..." : "Place Order"}
        </Button>
      </div>
    </div>
  );
}