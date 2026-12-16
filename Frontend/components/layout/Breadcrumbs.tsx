import React from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter, usePathname } from "expo-router";
import FontAwesome6 from "react-native-vector-icons/FontAwesome6";

interface BreadcrumbItem {
   label: string;
   path?: string;
}

interface BreadcrumbsProps {
   items?: BreadcrumbItem[];
   productName?: string;
   categoryName?: string;
   categoryId?: string;
}

// Category names are stored in upper case (e.g. "PANTRY"); show them the same way
// as the category page does ("Pantry").
function toTitleCase(input: string): string {
   return input.trim().toLowerCase().replace(/\b[a-z]/g, (m) => m.toUpperCase());
}

export default function Breadcrumbs({ items, productName, categoryName, categoryId }: BreadcrumbsProps) {
   const router = useRouter();
   const pathname = usePathname();

   // If items are provided, use them; otherwise generate from pathname
   let breadcrumbItems: BreadcrumbItem[] = [];

   if (items) {
      breadcrumbItems = items;
   } else {
      // Default breadcrumbs
      breadcrumbItems = [
         { label: "Home", path: "/" },
      ];

      if (categoryName && categoryName.trim()) {
         // The category route (/category/[id]) expects the category id, not a name slug.
         // Without an id the category is shown as plain text instead of a broken link.
         breadcrumbItems.push({
            label: toTitleCase(categoryName),
            path: categoryId ? `/category/${encodeURIComponent(categoryId)}` : undefined,
         });
      }

      if (productName) {
         breadcrumbItems.push({
            label: productName,
         });
      }
   }

   return (
      <View className="bg-white border-b border-gray-100 px-4 md:px-8 py-3">
         <View className="flex-row items-center gap-2">
            {breadcrumbItems.map((item, index) => {
               const isLast = index === breadcrumbItems.length - 1;

               return (
                  <React.Fragment key={index}>
                     {item.path && !isLast ? (
                        <Pressable onPress={() => router.push(item.path!)}>
                           <Text className="text-xs text-gray-500">
                              {item.label}
                           </Text>
                        </Pressable>
                     ) : (
                        <Text
                           className={`text-xs ${
                              isLast ? "text-gray-900 font-medium" : "text-gray-500"
                           }`}
                        >
                           {item.label}
                        </Text>
                     )}
                     {!isLast && (
                        <FontAwesome6 name="chevron-right" size={10} color="#9CA3AF" />
                     )}
                  </React.Fragment>
               );
            })}
         </View>
      </View>
   );
}

