import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { cartStore, normalizeSizeOptions } from './cartStore';

export function useCart() {
  const [items, setItems] = useState(() => cartStore.getItems());

  useEffect(() => {
    return cartStore.subscribe(setItems);
  }, []);

  const addItem = useCallback((product) => {
    return cartStore.addItem(product);
  }, []);

  const updateQuantity = useCallback((item, quantity) => {
    return cartStore.updateQuantity(item, quantity);
  }, []);

  const updateSize = useCallback((item, selectedSize) => {
    return cartStore.updateSize(item, selectedSize);
  }, []);

  const removeItem = useCallback((item) => {
    cartStore.removeItem(item);
  }, []);

  const clearCart = useCallback(() => {
    cartStore.clear();
  }, []);

  const itemCount = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total + Math.max(0, Number(item.quantity) || 0),
        0
      ),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) =>
          total +
          Math.max(0, Number(item.priceKes) || 0) *
          Math.max(0, Number(item.quantity) || 0),
        0
      ),
    [items]
  );

  const hasMissingSizes = useMemo(
    () =>
      items.some((item) => {
        const sizes = normalizeSizeOptions(
          item.sizeOptions ?? item.sizes
        );

        return sizes.length > 0 && !item.selectedSize;
      }),
    [items]
  );

  const hasInvalidSizes = useMemo(
    () =>
      items.some((item) => {
        const sizes = normalizeSizeOptions(
          item.sizeOptions ?? item.sizes
        );

        return (
          sizes.length > 0 &&
          item.selectedSize &&
          !sizes.includes(item.selectedSize)
        );
      }),
    [items]
  );

  const hasStockIssues = useMemo(
    () =>
      items.some((item) => {
        if (item.stockQuantity === null || item.stockQuantity === undefined) {
          return false;
        }

        const stock = Number(item.stockQuantity);
        const quantity = Number(item.quantity);

        return (
          !Number.isFinite(stock) ||
          stock <= 0 ||
          quantity > stock
        );
      }),
    [items]
  );

  const canCheckout =
    items.length > 0 &&
    !hasMissingSizes &&
    !hasInvalidSizes &&
    !hasStockIssues;

  return {
    items,
    itemCount,
    subtotal,
    hasMissingSizes,
    hasInvalidSizes,
    hasStockIssues,
    canCheckout,
    addItem,
    updateQuantity,
    updateSize,
    removeItem,
    clearCart,
  };
}