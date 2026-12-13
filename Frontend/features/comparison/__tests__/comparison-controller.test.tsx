import React from "react";
import renderer, { act } from "react-test-renderer";
import { searchComparisonProducts } from "../../../services/comparisons";
import { useProductComparisonController } from "../useComparisonControllers";

jest.mock("@react-native-async-storage/async-storage", () => ({
   getItem: jest.fn(),
   setItem: jest.fn(),
}));

jest.mock("../../../services/comparisons", () => ({
   ...jest.requireActual("../../../services/comparisons"),
   searchComparisonProducts: jest.fn(),
   trackComparisonEvents: jest.fn().mockResolvedValue(undefined),
}));

const mockSearchComparisonProducts = searchComparisonProducts as jest.MockedFunction<typeof searchComparisonProducts>;

describe("product comparison search controller", () => {
   let controller: ReturnType<typeof useProductComparisonController>;

   function Harness() {
      controller = useProductComparisonController();
      return null;
   }

   beforeEach(() => {
      jest.useFakeTimers();
      mockSearchComparisonProducts.mockReset();
   });

   afterEach(() => {
      jest.useRealTimers();
   });


   it("marks an empty search as completed only after the request succeeds", async () => {
      mockSearchComparisonProducts.mockResolvedValue([]);

      act(() => {
         renderer.create(<Harness />);
      });

      expect(controller.searchCompleted).toBe(false);

      act(() => {
         controller.setQuery("unknown product");
      });

      expect(controller.searchCompleted).toBe(false);

      await act(async () => {
         jest.advanceTimersByTime(250);
         await Promise.resolve();
      });

      expect(controller.results).toEqual([]);
      expect(controller.searchCompleted).toBe(true);
      expect(controller.searchLoading).toBe(false);
      expect(controller.searchError).toBeNull();
   });

   it("resets search completion when the query changes or is cleared", async () => {
      mockSearchComparisonProducts.mockResolvedValue([]);

      act(() => {
         renderer.create(<Harness />);
      });

      act(() => {
         controller.setQuery("unknown product");
      });

      await act(async () => {
         jest.advanceTimersByTime(250);
         await Promise.resolve();
      });

      expect(controller.searchCompleted).toBe(true);

      act(() => {
         controller.setQuery("another product");
      });

      expect(controller.searchCompleted).toBe(false);

      act(() => {
         controller.clear();
      });

      expect(controller.searchCompleted).toBe(false);
   });

   it("exposes search failures instead of silently returning an empty result", async () => {
      mockSearchComparisonProducts.mockRejectedValue(new Error("Product search is temporarily unavailable."));

      act(() => {
         renderer.create(<Harness />);
      });
      act(() => {
         controller.setQuery("apple sauce");
      });
      await act(async () => {
         jest.advanceTimersByTime(250);
         await Promise.resolve();
      });

      expect(controller.results).toEqual([]);
      expect(controller.searchError).toBe("Product search is temporarily unavailable.");
      expect(controller.searchCompleted).toBe(false);
      expect(controller.searchLoading).toBe(false);
   });

   it("retries the current search after a transient failure", async () => {
      mockSearchComparisonProducts
         .mockRejectedValueOnce(new Error("Temporary failure"))
         .mockResolvedValueOnce([]);

      act(() => {
         renderer.create(<Harness />);
      });
      act(() => {
         controller.setQuery("apple sauce");
      });
      await act(async () => {
         jest.advanceTimersByTime(250);
         await Promise.resolve();
      });

      act(() => {
         controller.retrySearch();
      });
      await act(async () => {
         jest.advanceTimersByTime(250);
         await Promise.resolve();
      });

      expect(mockSearchComparisonProducts).toHaveBeenCalledTimes(2);
      expect(controller.searchError).toBeNull();
      expect(controller.searchCompleted).toBe(true);
   });
});
