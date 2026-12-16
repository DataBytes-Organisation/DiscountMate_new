import React from "react";
import { View, ScrollView } from "react-native";
import { Slot, useSegments } from "expo-router";
import AppHeader from "../../components/layout/Header";
import SearchBar from "../../components/layout/SearchBar";

export default function TabsLayout() {
   const segments = useSegments();

   // Determine if we're on a product page
   const isProductPage = segments.includes("product") && segments.length > 1;

   return (
      <View className="flex-1 bg-[#F3F4F6]">
         <AppHeader />
         <View className="mb-1">
            <SearchBar />
         </View>

         <ScrollView
            className="flex-1"
            contentContainerStyle={isProductPage ? { paddingBottom: 24 } : { paddingHorizontal: 16, paddingBottom: 24 }}
         >
            <Slot />
         </ScrollView>
      </View>
   );
}
