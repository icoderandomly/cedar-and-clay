import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'cc_guest_cart';

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const loadAuthenticatedState = useCallback(async () => {
    setCartLoading(true);
    try {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        await api.post('/cart/sync', { items: guestItems });
        localStorage.removeItem(GUEST_CART_KEY);
      }
      const [cartRes, wishRes] = await Promise.all([api.get('/cart'), api.get('/wishlist')]);
      setItems(cartRes.data.items || []);
      setWishlistIds((wishRes.data.products || []).map((p) => p._id));
    } catch {
      setItems([]);
    } finally {
      setCartLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      loadAuthenticatedState();
    } else {
      setItems(readGuestCart());
      setWishlistIds([]);
    }
  }, [authLoading, isAuthenticated, loadAuthenticatedState]);

  const addItem = async (product, quantity = 1, selectedVariant = '') => {
    if (!isAuthenticated) {
      const current = readGuestCart();
      const idx = current.findIndex(
        (item) => item.productId === product._id && (item.selectedVariant || '') === selectedVariant
      );
      const nextQty = idx >= 0 ? current[idx].quantity + quantity : quantity;
      if (nextQty > product.stock) {
        showToast(`Only ${product.stock} unit(s) available in stock.`, 'error');
        return false;
      }
      if (idx >= 0) {
        current[idx].quantity = nextQty;
      } else {
        current.push({
          _id: `${product._id}-${selectedVariant || 'default'}`,
          productId: product._id,
          name: product.name,
          slug: product.slug,
          image: product.images?.[0] || '',
          price: product.price,
          stock: product.stock,
          quantity,
          selectedVariant
        });
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(current));
      setItems([...current]);
      showToast(`${product.name} added to bag.`, 'success');
      return true;
    }

    try {
      const { data } = await api.post('/cart', {
        productId: product._id,
        quantity,
        selectedVariant
      });
      setItems(data.items || []);
      showToast(`${product.name} added to bag.`, 'success');
      return true;
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
      return false;
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    if (!isAuthenticated) {
      const current = readGuestCart();
      const updated = current
        .map((item) => {
          if (item._id !== itemId) return item;
          if (quantity > item.stock) {
            showToast(`Only ${item.stock} available in stock.`, 'error');
            return item;
          }
          return { ...item, quantity };
        })
        .filter((item) => item.quantity > 0);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(updated));
      setItems(updated);
      return;
    }

    try {
      const { data } = await api.put('/cart/item', { itemId, quantity });
      setItems(data.items || []);
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const removeItem = async (itemId) => {
    if (!isAuthenticated) {
      const updated = readGuestCart().filter((item) => item._id !== itemId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(updated));
      setItems(updated);
      showToast('Item removed from bag.');
      return;
    }

    try {
      const { data } = await api.delete(`/cart/item/${itemId}`);
      setItems(data.items || []);
      showToast('Item removed from bag.');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    }
  };

  const clearBag = async () => {
    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY);
      setItems([]);
      return;
    }
    try {
      await api.delete('/cart');
      setItems([]);
    } catch {
      setItems([]);
    }
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please log in to save items to your wishlist.', 'error');
      return false;
    }
    try {
      const { data } = await api.post('/wishlist/toggle', { productId });
      setWishlistIds((data.products || []).map((p) => p._id));
      showToast(data.added ? 'Saved to your wishlist.' : 'Removed from wishlist.', 'success');
      return true;
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
      return false;
    }
  };

  const subtotal = Number(
    items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0).toFixed(2)
  );
  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity), 0);
  const shipping = subtotal === 0 ? 0 : subtotal >= 2000 ? 0 : 120;
  const tax = Number((subtotal * 0.05).toFixed(2));
  const total = Number((subtotal + shipping + tax).toFixed(2));

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        shipping,
        tax,
        total,
        wishlistIds,
        cartLoading,
        addItem,
        updateQuantity,
        removeItem,
        clearBag,
        toggleWishlist,
        reloadCart: loadAuthenticatedState
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
