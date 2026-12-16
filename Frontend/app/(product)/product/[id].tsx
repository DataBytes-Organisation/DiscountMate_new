// app/(product)/product/[id].tsx
import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";

import ProductHeroSection, {
   type ProductSummary,
} from "../../../components/product/ProductHeroSection";
import Breadcrumbs from "../../../components/layout/Breadcrumbs";
import ProductSidebarQuickPanel from "../../../components/product/ProductSidebarQuickPanel";
import ProductPriceComparison from "../../../components/product/ProductPriceComparison";
import ProductPriceHistory from "../../../components/product/ProductPriceHistory";
import ProductSmartInsights from "../../../components/product/ProductSmartInsights";
import ProductSubstitutions from "../../../components/product/ProductSubstitutions";
import ProductRelatedProducts from "../../../components/product/ProductRelatedProducts";
import FooterSection from "../../../components/home/FooterSection";

export default function ProductDetailPage() {
   const { id } = useLocalSearchParams<{ id: string }>();
   const [summary, setSummary] = useState<ProductSummary | null>(null);

   // Clear the previous product's breadcrumb when navigating to another product.
   useEffect(() => {
      setSummary(null);
   }, [id]);

   const handleProductLoaded = useCallback((loaded: ProductSummary | null) => {
      setSummary(loaded);
   }, []);

   return (
      <View className="flex-1 bg-[#F9FAFB]">
         {/* Breadcrumbs - built from the loaded product (Home > Category > Product) */}
         <Breadcrumbs
            categoryName={summary?.categoryName ?? undefined}
            categoryId={summary?.categoryId ?? undefined}
            productName={summary?.productName ?? undefined}
         />

         <View className="px-4 pt-4 pb-0 flex-row gap-4">
            {/* Main Content Area - Left */}
            <View className="flex-1">
               {/* Hero Section */}
               <ProductHeroSection productId={id} onProductLoaded={handleProductLoaded} />

               {/* Main Content Sections */}
               <View className="mt-6">
                  {/* Price Comparison */}
                  <ProductPriceComparison productId={id} />

                  {/* Price History */}
                  <ProductPriceHistory productId={id} />

                  {/* Smart Insights */}
                  <ProductSmartInsights productId={id} />

                  {/* Substitutions */}
                  <View className="mt-6">
                     <ProductSubstitutions productId={id} />
                  </View>
               </View>
            </View>

            {/* Right Sidebar */}
            <View className="w-[260px]">
               <ProductSidebarQuickPanel productId={id} />
            </View>
         </View>

         {/* Related Products - full width */}
         <ProductRelatedProducts productId={id} fullWidth />

         <FooterSection disableEdgeOffset />
      </View>
   );
}