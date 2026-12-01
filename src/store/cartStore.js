import { storage } from '../lib/storage';

const CART_KEY = 'nexcart_cart';
const listeners = new Set();

export function normalizeSizeOptions(sizes) {
  if (Array.isArray(sizes)) {
    return [...new Set(
      sizes
        .map((size) => String(size ?? '').trim())
        .filter(Boolean)
    )];
  }

  if (typeof sizes !== 'string' || !sizes.trim()) {
    return [];
  }

  const value = sizes.trim();

  try {
    const parsed = JSON.parse(value);

    if (Array.isArray(parsed)) {
      return normalizeSizeOptions(parsed);
    }
  } catch {
    // Continue with delimited text.
  }

  return [...new Set(
    value
      .split(/[,;|\n]+/)
      .map((size) => size.trim())
      .filter(Boolean)
  )];
}

function getProductId(item) {
  return item?.productId ?? item?.id ?? item?.product?.id;
}

function normalizeCartItem(item) {
  const productId = getProductId(item);
  const sizeOptions = normalizeSizeOptions(
    item.sizeOptions ?? item.sizes
  );

  return {
    ...item,
    productId,
    sizeOptions,
    sizes: sizeOptions,
    selectedSize: item.selectedSize || null,
    quantity: Math.max(
      1,
      Math.floor(Number(item.quantity) || 1)
    ),
    priceKes: Number(item.priceKes ?? item.price ?? 0),
  };
}

function readItems() {
  const storedItems = storage.get(CART_KEY, []);

  if (!Array.isArray(storedItems)) {
    return [];
  }

  return storedItems
    .filter((item) => getProductId(item) != null)
    .map(normalizeCartItem);
}

function notify() {
  const items = readItems();
  listeners.forEach((listener) => listener(items));
}

function writeItems(items) {
  const normalizedItems = items.map(normalizeCartItem);

  storage.set(CART_KEY, normalizedItems);
  notify();

  return normalizedItems;
}

export const cartStore = {
  getItems: readItems,

  saveItems(items) {
    return writeItems(items);
  },

  addItem(product) {
    const productId = getProductId(product);

    if (productId == null) {
      return {
        added: false,
        message: 'Invalid product.',
      };
    }

    const stockQuantity =
      product.stockQuantity == null
        ? null
        : Number(product.stockQuantity);

    if (stockQuantity !== null && stockQuantity <= 0) {
      return {
        added: false,
        message: 'This product is currently out of stock.',
      };
    }

    const items = readItems();

    const alreadyAdded = items.some(
      (item) => String(item.productId) === String(productId)
    );

    if (alreadyAdded) {
      return {
        added: false,
        message: 'This product is already in your cart.',
      };
    }

    const sizeOptions = normalizeSizeOptions(
      product.sizeOptions ?? product.sizes
    );

    const newItem = normalizeCartItem({
      ...product,
      id: product.id ?? productId,
      productId,
      sizeOptions,
      selectedSize: null,
      quantity: 1,
      stockQuantity,
      priceKes: Number(product.priceKes ?? product.price ?? 0),
    });

    writeItems([...items, newItem]);

    return {
      added: true,
      message: 'Product added to cart.',
    };
  },

  updateItem(item, updates) {
    const productId = getProductId(item);

    const updatedItems = readItems().map((cartItem) =>
      String(cartItem.productId) === String(productId)
        ? normalizeCartItem({ ...cartItem, ...updates })
        : cartItem
    );

    writeItems(updatedItems);
  },

  updateSize(item, selectedSize) {
    const productId = getProductId(item);
    const items = readItems();

    const currentItem = items.find(
      (cartItem) =>
        String(cartItem.productId) === String(productId)
    );

    if (!currentItem) {
      return 'This product is no longer in your cart.';
    }

    const options = currentItem.sizeOptions;
    const nextSize = selectedSize || null;

    if (options.length && nextSize && !options.includes(nextSize)) {
      return 'Please select a valid size.';
    }

    if (!options.length && nextSize) {
      return 'This product does not have size options.';
    }

    writeItems(
      items.map((cartItem) =>
        String(cartItem.productId) === String(productId)
          ? { ...cartItem, selectedSize: nextSize }
          : cartItem
      )
    );

    return '';
  },

  updateQuantity(item, quantity) {
    const productId = getProductId(item);
    const nextQuantity = Math.floor(Number(quantity));

    if (!Number.isFinite(nextQuantity) || nextQuantity < 1) {
      return 'Quantity must be at least 1.';
    }

    const items = readItems();

    const currentItem = items.find(
      (cartItem) =>
        String(cartItem.productId) === String(productId)
    );

    if (!currentItem) {
      return 'This product is no longer in your cart.';
    }

    const stock = currentItem.stockQuantity;

    if (stock != null && nextQuantity > Number(stock)) {
      return `Only ${stock} unit(s) are available.`;
    }

    writeItems(
      items.map((cartItem) =>
        String(cartItem.productId) === String(productId)
          ? { ...cartItem, quantity: nextQuantity }
          : cartItem
      )
    );

    return '';
  },

  removeItem(item) {
    const productId = getProductId(item);

    writeItems(
      readItems().filter(
        (cartItem) =>
          String(cartItem.productId) !== String(productId)
      )
    );
  },

  clear() {
    storage.remove(CART_KEY);
    notify();
  },

  subscribe(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
  },
};