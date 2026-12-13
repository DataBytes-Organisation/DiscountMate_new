import React from "react";
import renderer, { act } from "react-test-renderer";
import { GroceryListComparison } from "../GroceryListComparison";
import type { GroceryComparisonRun } from "../../../types/Comparison";

jest.mock("expo-router", () => ({
    useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
    getItem: jest.fn(),
    setItem: jest.fn(),
}));

jest.mock("react-native-vector-icons/FontAwesome6", () => "Icon");

jest.mock("../../../app/(tabs)/ShoppingListsContext", () => ({
    useShoppingLists: () => ({
        lists: [{
            id: "list-1",
            name: "Weekly groceries",
            description: "",
            accent: "emerald",
            createdLabel: "Today",
            updatedLabel: "Today",
            items: [
                { id: "item-1", name: "Milk", price: 4.5, quantity: 1 },
                { id: "item-2", name: "Bread", price: 3, quantity: 1 },
                { id: "item-3", name: "Rice", price: 18, quantity: 1 },
            ],
            total: 25.5,
            savings: 5,
        }],
        activeListId: "list-1",
        isLoading: false,
        isAuthenticated: true,
        setActiveList: jest.fn(),
        updateListItemQuantity: jest.fn(),
    }),
}));

const mockRun: GroceryComparisonRun = {
    id: "run-1",
    parentRunId: null,
    listId: "list-1",
    listName: "Weekly groceries",
    status: "completed",
    objective: "lowest_total",
    maxRetailers: 2,
    allowStoreBrandSubstitutions: true,
    calculationPolicyVersion: "test",
    dataWatermark: null,
    createdAt: "2026-11-26T00:00:00Z",
    items: [
        { productId: "item-1", name: "Milk", quantity: 1 },
        { productId: "item-2", name: "Bread", quantity: 1 },
        { productId: "item-3", name: "Rice", quantity: 1 },
    ],
    retailerResults: [
        {
            retailerId: "aldi",
            retailerName: "ALDI",
            total: { amount: "25.50", currency: "AUD" },
            savings: { amount: "5.00", currency: "AUD" },
            savingsStatus: "verified",
            comparableItemCount: 3,
            coverage: { found: 3, total: 3 },
            substitutions: 0,
            rankEligible: true,
            itemResults: [],
        },
        {
            retailerId: "coles",
            retailerName: "Coles",
            total: { amount: "30.50", currency: "AUD" },
            savings: { amount: "0.00", currency: "AUD" },
            savingsStatus: "verified",
            comparableItemCount: 3,
            coverage: { found: 3, total: 3 },
            substitutions: 0,
            rankEligible: true,
            itemResults: [],
        },
        {
            retailerId: "iga",
            retailerName: "IGA",
            total: { amount: "18.00", currency: "AUD" },
            savings: null,
            savingsStatus: "unavailable",
            comparableItemCount: 0,
            coverage: { found: 2, total: 3 },
            substitutions: 0,
            rankEligible: false,
            itemResults: [],
        },
    ],
    plans: [],
    unavailableProductIds: [],
    warnings: [],
    suggestions: [],
};

const mockGroceryController = {
    objective: "lowest_total",
    maxRetailers: 2,
    allowStoreBrandSubstitutions: true,
    run: mockRun as GroceryComparisonRun | null,
    loading: false,
    error: null as string | null,
    errorCode: null as string | null,
    execute: jest.fn(),
    clear: jest.fn(),
    setRun: jest.fn(),
    setObjective: jest.fn(),
    setMaxRetailers: jest.fn(),
    setAllowStoreBrandSubstitutions: jest.fn(),
};

jest.mock("../useComparisonControllers", () => ({
    useGroceryComparisonController: () => mockGroceryController,
}));

describe("Grocery comparison totals and savings", () => {
    let tree: renderer.ReactTestRenderer;

    beforeEach(() => {
        act(() => {
            tree = renderer.create(<GroceryListComparison />);
        });
    });

    afterEach(() => {
        act(() => tree.unmount());
    });

    it("displays retailer totals", () => {
        const text = JSON.stringify(tree.toJSON());
        expect(text).toContain("$25.50");
        expect(text).toContain("$30.50");
        expect(text).toContain("$18.00");
    });

    it("displays verified savings", () => {
        expect(JSON.stringify(tree.toJSON())).toContain("Save $5.00");
    });

    it("displays zero savings correctly", () => {
        expect(JSON.stringify(tree.toJSON())).toContain("Save $0.00");
    });

    it("handles unavailable savings", () => {
        expect(JSON.stringify(tree.toJSON())).toContain("No comparable price");
    });

    it("explains partial basket coverage", () => {
        expect(JSON.stringify(tree.toJSON())).toContain(
            "Partial totals show available items"
        );
    });
});

describe("Unavailable grocery products", () => {
    let tree: renderer.ReactTestRenderer;

    beforeEach(() => {
        act(() => {
            tree = renderer.create(<GroceryListComparison />);
        });
    });

    afterEach(() => {
        act(() => tree.unmount());
    });

    it("shows an empty state when no compatible basket plan exists", () => {
        expect(JSON.stringify(tree.toJSON())).toContain(
            "No basket plan available"
        );
    });

    it("explains when compatible retailer prices are unavailable", () => {
        expect(JSON.stringify(tree.toJSON())).toContain(
            "The selected list does not currently have compatible retailer prices."
        );
    });

    it("provides fallback information for unavailable products", () => {
        expect(JSON.stringify(tree.toJSON())).toContain(
            "Unavailable or not yet mapped"
        );
    });
});

describe("Grocery product substitution labels", () => {
    it("distinguishes substituted products from exact matches", () => {
        const originalPlans = mockRun.plans;

        mockRun.plans = [{
            id: "plan-test",
            retailers: [
                { retailerId: "aldi", retailerName: "ALDI" },
            ],
            items: [
                {
                    lineItemId: "item-1",
                    productId: "replacement-1",
                    productName: "Store Brand Milk",
                    imageUrl: null,
                    quantity: 1,
                    retailerId: "aldi",
                    retailerName: "ALDI",
                    price: { amount: "3.00", currency: "AUD" },
                    productUrl: null,
                    observedAt: "2026-11-26T00:00:00Z",
                    substitution: { originalProductId: "item-1" },
                },
                {
                    lineItemId: "item-2",
                    productId: "item-2",
                    productName: "Bread",
                    imageUrl: null,
                    quantity: 1,
                    retailerId: "aldi",
                    retailerName: "ALDI",
                    price: { amount: "2.50", currency: "AUD" },
                    productUrl: null,
                    observedAt: "2026-11-26T00:00:00Z",
                    substitution: null,
                },
            ],
            total: { amount: "5.50", currency: "AUD" },
            savings: null,
            savingsStatus: "unavailable",
            comparableItemCount: 0,
            coverage: { found: 2, total: 3 },
            substitutions: 1,
        }];

        let tree: renderer.ReactTestRenderer;

        try {
            act(() => {
                tree = renderer.create(<GroceryListComparison />);
            });

            const text = tree!.root.findAllByType("Text" as any)
                .map((node) => node.props.children)
                .flat(Infinity)
                .join("");

            expect(text).toContain("Store Brand MilkSubstitution · qty 1");
            expect(text).toContain("BreadExact match · qty 1");
            expect(text).toContain("MilkALDI · substitution");
            expect(text).toContain("BreadALDI · latest exact offer");
            expect(text).not.toContain("Store Brand MilkExact match");
        } finally {
            if (tree!) {
                act(() => tree.unmount());
            }
            mockRun.plans = originalPlans;
        }
    });
});

describe("Grocery comparison loading and error states", () => {
    let tree: renderer.ReactTestRenderer | undefined;

    beforeEach(() => {
        Object.assign(mockGroceryController, {
            run: null,
            loading: false,
            error: null,
            errorCode: null,
        });
        mockGroceryController.execute.mockClear();
    });

    afterEach(() => {
        if (tree) {
            act(() => tree!.unmount());
            tree = undefined;
        }

        Object.assign(mockGroceryController, {
            run: mockRun,
            loading: false,
            error: null,
            errorCode: null,
        });
    });

    function renderComparison() {
        act(() => {
            tree = renderer.create(<GroceryListComparison />);
        });
        return JSON.stringify(tree!.toJSON());
    }

    it("shows a loading message while comparing products", () => {
        mockGroceryController.loading = true;

        expect(renderComparison()).toContain(
            "Comparing your basket across retailers"
        );
    });

    it("shows an error message when comparison fails", () => {
        mockGroceryController.error = "Unable to compare your basket.";

        const text = renderComparison();

        expect(text).toContain("Comparison unavailable");
        expect(text).toContain("Unable to compare your basket.");
    });

    it("allows the user to retry a failed comparison", () => {
        mockGroceryController.error = "Connection failed.";

        renderComparison();

        act(() => {
            tree!.root.findByProps({
                accessibilityLabel: "Retry",
            }).props.onPress();
        });

        expect(mockGroceryController.execute).toHaveBeenCalledTimes(1);
    });

    it("explains when no products can be mapped", () => {
        mockGroceryController.errorCode = "no_mapped_items";

        expect(renderComparison()).toContain(
            "No comparable products in this list yet"
        );
    });

    it("shows a refresh message while keeping previous results", () => {
        mockGroceryController.run = mockRun;
        mockGroceryController.loading = true;

        const text = renderComparison();

        expect(text).toContain("Refreshing this comparison");
        expect(text).toContain("$25.50");
    });

    it("warns the user when refreshing previous results fails", () => {
        mockGroceryController.run = mockRun;
        mockGroceryController.error = "Unable to refresh comparison.";

        const text = renderComparison();

        expect(text).toContain("$25.50");
        expect(text).toContain("Unable to refresh comparison.");
    });
});
