import React from "react";
import renderer, { act } from "react-test-renderer";
import ProductHeroSection from "../ProductHeroSection";

jest.mock("@react-native-async-storage/async-storage", () => ({
   getItem: jest.fn(),
   setItem: jest.fn(),
}));
jest.mock("expo-router", () => ({
   useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("react-native-vector-icons/FontAwesome6", () => "FontAwesome6");

// A fetch mock whose responses are released by the test, in any order.
type PendingRequest = {
   id: string;
   signal?: AbortSignal;
   respond: (body: unknown, ok?: boolean) => void;
   fail: (error: unknown) => void;
};
let requests: PendingRequest[] = [];

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

const product = (id: string, name: string, category: string) => ({
   _id: id,
   product_name: name,
   category_id: `cat-${id}`,
   category_name: category,
   description: `<p>About ${name}</p>`,
});

const render = (productId: string, onProductLoaded: jest.Mock) => (
   <ProductHeroSection productId={productId} onProductLoaded={onProductLoaded} />
);

const screenText = (tree: renderer.ReactTestRenderer) => JSON.stringify(tree.toJSON());

beforeEach(() => {
   requests = [];
   (global as unknown as { fetch: unknown }).fetch = jest.fn(
      (url: string, init?: { signal?: AbortSignal }) =>
         new Promise((resolve, reject) => {
            requests.push({
               id: decodeURIComponent(url.split("/products/")[1]),
               signal: init?.signal,
               respond: (body, ok = true) =>
                  resolve({
                     ok,
                     status: ok ? 200 : 404,
                     json: async () => body,
                     text: async () => JSON.stringify(body),
                  }),
               fail: reject,
            });
         })
   );
   jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
   jest.restoreAllMocks();
});

describe("ProductHeroSection fetch reliability", () => {
   it("ignores a slow response for a product the user has already left", async () => {
      const onLoaded = jest.fn();
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
         tree = renderer.create(render("A", onLoaded));
      });
      await act(async () => {
         tree.update(render("B", onLoaded));
      });

      expect(requests.map((r) => r.id)).toEqual(["A", "B"]);
      expect(requests[0].signal?.aborted).toBe(true);

      // B answers first, then the stale A response arrives late.
      await act(async () => {
         requests[1].respond(product("B", "Product B", "BEVERAGES"));
         await tick();
      });
      await act(async () => {
         requests[0].respond(product("A", "Product A", "DAIRY"));
         await tick();
      });

      expect(screenText(tree)).toContain("Product B");
      expect(screenText(tree)).not.toContain("Product A");
      expect(onLoaded).toHaveBeenLastCalledWith({
         productName: "Product B",
         categoryId: "cat-B",
         categoryName: "BEVERAGES",
      });
      expect(onLoaded).not.toHaveBeenCalledWith(
         expect.objectContaining({ productName: "Product A" })
      );
   });

   it("treats an aborted request as cancelled, not as an error", async () => {
      const onLoaded = jest.fn();
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
         tree = renderer.create(render("A", onLoaded));
      });
      await act(async () => {
         tree.update(render("B", onLoaded));
      });
      await act(async () => {
         requests[1].respond(product("B", "Product B", "BEVERAGES"));
         await tick();
      });
      await act(async () => {
         requests[0].fail(Object.assign(new Error("aborted"), { name: "AbortError" }));
         await tick();
      });

      expect(screenText(tree)).toContain("Product B");
      expect(onLoaded).toHaveBeenLastCalledWith(
         expect.objectContaining({ productName: "Product B" })
      );
      expect(console.error).not.toHaveBeenCalled();
   });

   it("clears the previous product when the next request returns an error status", async () => {
      const onLoaded = jest.fn();
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
         tree = renderer.create(render("A", onLoaded));
      });
      await act(async () => {
         requests[0].respond(product("A", "Product A", "DAIRY"));
         await tick();
      });
      expect(screenText(tree)).toContain("Product A");

      await act(async () => {
         tree.update(render("missing", onLoaded));
      });
      await act(async () => {
         requests[1].respond({ message: "Product not found" }, false);
         await tick();
      });

      expect(screenText(tree)).not.toContain("Product A");
      expect(onLoaded).toHaveBeenLastCalledWith(null);
   });

   it("clears the previous product when the next request fails with a network error", async () => {
      const onLoaded = jest.fn();
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
         tree = renderer.create(render("A", onLoaded));
      });
      await act(async () => {
         requests[0].respond(product("A", "Product A", "DAIRY"));
         await tick();
      });

      await act(async () => {
         tree.update(render("C", onLoaded));
      });
      await act(async () => {
         requests[1].fail(new Error("Network request failed"));
         await tick();
      });

      expect(screenText(tree)).not.toContain("Product A");
      expect(onLoaded).toHaveBeenLastCalledWith(null);
   });

   it("aborts the open request when the page unmounts", async () => {
      const onLoaded = jest.fn();
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
         tree = renderer.create(render("A", onLoaded));
      });
      await act(async () => {
         tree.unmount();
      });

      expect(requests[0].signal?.aborted).toBe(true);
   });
});
