
import { Routes, Route, Navigate } from 'react-router-dom';

import StorefrontLayout from './layout/StorefrontLayout.jsx';
import AdminLayout from './layout/AdminLayout.jsx';
import ProtectedRoute from './layout/ProtectedRoute.jsx';

import OwnerRegistrationGate from './components/auth/OwnerRegistrationGate.jsx';

import Home from './pages/storefront/Home.jsx';
import ProductDetail from './pages/storefront/ProductDetail.jsx';
import CartPage from './pages/storefront/CartPage.jsx';
import Checkout from './pages/storefront/Checkout.jsx';
import OrderConfirmation from './pages/storefront/OrderConfirmation.jsx';
import TrackOrder from './pages/storefront/TrackOrder.jsx';

import Login from './pages/auth/Login.jsx';

import Dashboard from './pages/admin/Dashboard.jsx';
import ProductList from './pages/admin/ProductList.jsx';
import ProductForm from './pages/admin/ProductForm.jsx';
import CategoryPage from './pages/admin/CategoryPage.jsx';
import OrderList from './pages/admin/OrderList.jsx';
import OrderDetail from './pages/admin/OrderDetail.jsx';
import ProfilePage from './pages/admin/ProfilePage.jsx';

import CheckoutGuard from './components/cart/CheckoutGuard.jsx';

export default function App() {
  return (
    <Routes>
      {/* CUSTOMER STOREFRONT */}

      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<CartPage />} />

        <Route element={<CheckoutGuard />}>
          <Route path="/checkout" element={<Checkout />} />
        </Route>

        <Route
          path="/orders/confirmation/:orderNumber"
          element={<OrderConfirmation />}
        />

        <Route path="/track-order" element={<TrackOrder />} />
      </Route>

      {/* AUTHENTICATION */}

      <Route path="/admin/login" element={<Login />} />

      <Route
        path="/admin/register"
        element={<OwnerRegistrationGate />}
      />

      {/* PROTECTED ADMIN AREA */}

      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />

          <Route path="products" element={<ProductList />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id/edit" element={<ProductForm />} />

          <Route path="categories" element={<CategoryPage />} />

          <Route path="orders" element={<OrderList />} />
          <Route path="orders/:id" element={<OrderDetail />} />

          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* FALLBACK */}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
