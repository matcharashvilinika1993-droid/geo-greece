import { useState } from "react";
import { useLanguage } from "@/lib/language-context";
import { useCreateShopperOrder, useGetShopperOrders } from "@workspace/api-client-react";
import { BackButton } from "@/components/back-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag, Search, CreditCard, Truck } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const formSchema = z.object({
  brandName: z.string().min(2, "Brand is required"),
  itemDescription: z.string().min(10, "Description must be at least 10 characters"),
  size: z.string().optional(),
  budget: z.coerce.number().min(10, "Minimum budget is 10"),
  shippingAddress: z.string().min(5, "Address is required")
});

export default function Shopper() {
  const { t } = useLanguage();
  const createOrder = useCreateShopperOrder();
  const { data: orders } = useGetShopperOrders({ userId: 1 });
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      brandName: "",
      itemDescription: "",
      size: "",
      budget: 0,
      shippingAddress: ""
    }
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    createOrder.mutate({
      data: {
        userId: 1,
        ...values
      }
    }, {
      onSuccess: () => {
        form.reset();
        alert("Request submitted successfully!");
      }
    });
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <BackButton className="mb-4" />
      {/* Hero Section */}
      <section className="text-center mb-16 max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-primary to-yellow-200">
          Personal Shopper / pirad myidveli
        </h1>
        <p className="text-xl text-muted-foreground mb-12">
          Order from Official Brand Stores in Greece -- We Shop, You Receive
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="font-semibold">1. Submit Request</div>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <Search className="w-8 h-8" />
            </div>
            <div className="font-semibold">2. We Find It</div>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <CreditCard className="w-8 h-8" />
            </div>
            <div className="font-semibold">3. Approve & Pay</div>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
              <Truck className="w-8 h-8" />
            </div>
            <div className="font-semibold">4. We Ship</div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
        {/* Request Form */}
        <div className="bg-card p-8 rounded-2xl border border-border">
          <h2 className="text-2xl font-bold mb-6">Request an Item</h2>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Brand Name</label>
              <Input placeholder="Nike, Gucci, Apple..." {...form.register("brandName")} className="bg-background" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Item Description</label>
              <Textarea placeholder="Specific model, color, link if you have one..." {...form.register("itemDescription")} className="bg-background min-h-[100px]" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Size (Optional)</label>
                <Input placeholder="M, 42, etc." {...form.register("size")} className="bg-background" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Budget (EUR)</label>
                <Input type="number" placeholder="200" {...form.register("budget")} className="bg-background" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Shipping Address</label>
              <Textarea placeholder="Full address in Greece or Georgia" {...form.register("shippingAddress")} className="bg-background" />
            </div>
            <Button type="submit" disabled={createOrder.isPending} className="w-full bg-primary text-black font-bold h-12 mt-4 shadow-[0_0_15px_rgba(212,168,67,0.3)]">
              {createOrder.isPending ? "Submitting..." : "Submit Request"}
            </Button>
          </form>
        </div>

        {/* My Orders */}
        <div>
          <h2 className="text-2xl font-bold mb-6">My Shopper Orders</h2>
          <div className="space-y-4">
            {orders?.length === 0 && (
              <div className="p-8 text-center text-muted-foreground border border-border border-dashed rounded-xl">
                No orders yet. Submit a request to get started!
              </div>
            )}
            {orders?.map(order => (
              <Card key={order.id} className="border-border">
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg">{order.brandName}</h3>
                    <div className="text-primary font-semibold">€{order.budget}</div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{order.itemDescription}</p>
                  
                  <div className="bg-secondary/50 rounded-lg p-3 text-sm">
                    Status: <span className="font-bold uppercase tracking-wider">{order.status.replace(/_/g, ' ')}</span>
                  </div>
                  
                  {order.status === 'found_in_store' && (
                    <Button className="w-full mt-4 bg-primary text-black hover:bg-primary/90">
                      Approve and Pay
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}