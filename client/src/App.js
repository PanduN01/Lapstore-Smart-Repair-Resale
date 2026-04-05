import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";

import Home from "./pages/Home";
import BrandLaptops from "./pages/BrandLaptops";
import LaptopDetails from "./pages/LaptopDetails";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import ShopLaptops from "./pages/ShopLaptops";

import Login from "./pages/Login";
import ChooseSignup from "./pages/ChooseSignup";
import Signup from "./pages/Signup";
import TechnicianSignup from "./pages/TechnicianSignup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";

import AdminDashboard from "./pages/AdminDashboard";
import AdminAddLaptop from "./pages/AdminAddLaptop";
import AdminManageLaptops from "./pages/AdminManageLaptops";
import AIDiagnostics from "./pages/AIDiagnostics";
import AdminManageUsers from "./pages/AdminManageUsers";
import AdminAllOrders from "./pages/AdminAllOrders";
import AdminTechnicianRequests from "./pages/AdminTechnicianRequests";
import AdminManageTechnicians from "./pages/AdminManageTechnicians";
import AdminPurchases from "./pages/AdminPurchases";
import AdminLaptopPurchases from "./pages/AdminLaptopPurchases";
import AdminRepairPayments from "./pages/AdminRepairPayments";
import BookRepair from "./pages/BookRepair";
import ProfileDashboard from "./pages/ProfileDashboard";
import ProfileProgress from "./pages/ProfileProgress";
import ChangePassword from "./pages/ChangePassword";
import TechnicianDashboard from "./pages/TechnicianDashboard";
import TechnicianEarnings from "./pages/TechnicianEarnings";
import TechnicianRepairRequests from "./pages/TechnicianRepairRequests";
import TechnicianPendingRequests from "./pages/TechnicianPendingRequests";
import TechnicianActiveRepairs from "./pages/TechnicianActiveRepairs";
import UserBookings from "./pages/UserBookings";
import SellLaptop from "./pages/SellLaptop";
import MySellRequests from "./pages/MySellRequests";
import AdminSellRequests from "./pages/AdminSellRequests";
import RepairPayment from "./pages/RepairPayment";
import MyRepairBookings from "./pages/MyRepairBookings";
import Inbox from "./pages/Inbox";
import SellInbox from "./pages/SellInbox";
import Marketplace from "./pages/Marketplace";
import InquiryChat from "./pages/InquiryChat";
import MyInquiries from "./pages/MyInquiries";
import SellerInquiries from "./pages/SellerInquiries";
import SellerWallet from "./pages/SellerWallet";
import AdminWallet from "./pages/AdminWallet";
import AdminInquiryChat from "./pages/AdminInquiryChat";
import PaymentHistory from "./pages/PaymentHistory";
import About from "./pages/About";
import Contact from "./pages/Contact";
import TermsOfService from "./pages/TermsOfService";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import AIDiagnosticsInfo from "./pages/AIDiagnosticsInfo";
import AccountDeactivated from "./pages/AccountDeactivated";

import AdminRoute from "./components/AdminRoute";
import UserRoute from "./components/UserRoute";
import TechnicianRoute from "./components/TechnicianRoute";

const App = () => {
  // Note: localStorage clearing removed - users should stay logged in

  return (
    <AuthProvider>
      <ThemeProvider>
        <Router>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/shop-laptops" element={<ShopLaptops />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/ai-diagnostics-info" element={<AIDiagnosticsInfo />} />
            <Route path="/my-inquiries" element={<UserRoute><MyInquiries /></UserRoute>} />
            <Route path="/seller-inquiries" element={<UserRoute><SellerInquiries /></UserRoute>} />
            <Route path="/inquiry/:id" element={<UserRoute><InquiryChat /></UserRoute>} />
            <Route path="/wallet" element={<UserRoute><SellerWallet /></UserRoute>} />

            {/* Laptop Details */}
            <Route path="/laptop/:id" element={<LaptopDetails />} />

            {/* Brand pages - Dynamic route handles all brands */}
            <Route path="/laptop-repair/:brand" element={<BrandLaptops />} />

            {/* User auth */}
            <Route path="/login" element={<Login />} />
            <Route path="/choose-signup" element={<ChooseSignup />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/technician-signup" element={<TechnicianSignup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/account-deactivated" element={<AccountDeactivated />} />

            {/* Repair Booking - Public */}
            <Route path="/book-repair" element={<BookRepair />} />

            {/* AI Diagnostics */}
            <Route path="/ai-diagnostics" element={<AIDiagnostics />} />

            {/* Sell Laptop Routes */}
            <Route path="/sell-laptop" element={<SellLaptop />} />
            <Route path="/my-sell-requests" element={<MySellRequests />} />

            {/* ADMIN ROUTES */}
            <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
            <Route path="/admin/add-laptop" element={<AdminRoute><AdminAddLaptop /></AdminRoute>} />
            <Route path="/admin/manage-laptops" element={<AdminRoute><AdminManageLaptops /></AdminRoute>} />
            <Route path="/admin/purchases" element={<AdminRoute><AdminPurchases /></AdminRoute>} />
            <Route path="/admin/laptop-purchases" element={<AdminRoute><AdminLaptopPurchases /></AdminRoute>} />
            <Route path="/admin/orders" element={<AdminRoute><AdminAllOrders /></AdminRoute>} />
            <Route path="/admin/manage-users" element={<AdminRoute><AdminManageUsers /></AdminRoute>} />
            <Route path="/admin/technician-requests" element={<AdminRoute><AdminTechnicianRequests /></AdminRoute>} />
            <Route path="/admin/manage-technicians" element={<AdminRoute><AdminManageTechnicians /></AdminRoute>} />
            <Route path="/admin/sell-requests" element={<AdminRoute><AdminSellRequests /></AdminRoute>} />
            <Route path="/admin/repair-payments" element={<AdminRoute><AdminRepairPayments /></AdminRoute>} />
            <Route path="/admin/wallet" element={<AdminRoute><AdminWallet /></AdminRoute>} />
            <Route path="/admin/inquiry/:id" element={<AdminRoute><AdminInquiryChat /></AdminRoute>} />

            {/* TECHNICIAN ROUTES */}
            <Route path="/technician/dashboard" element={<TechnicianRoute requireApproval={true}><TechnicianDashboard /></TechnicianRoute>} />
            <Route path="/technician/earnings" element={<TechnicianRoute requireApproval={true}><TechnicianEarnings /></TechnicianRoute>} />
            <Route path="/technician/pending-requests" element={<TechnicianRoute requireApproval={true}><TechnicianPendingRequests /></TechnicianRoute>} />
            <Route path="/technician/active-repairs" element={<TechnicianRoute requireApproval={true}><TechnicianActiveRepairs /></TechnicianRoute>} />
            <Route path="/technician/repair-requests" element={<TechnicianRoute requireApproval={true}><TechnicianRepairRequests /></TechnicianRoute>} />
            <Route path="/technician/profile-progress" element={<TechnicianRoute><ProfileDashboard /></TechnicianRoute>} />

            {/* USER ROUTES */}
            <Route path="/dashboard" element={<UserRoute><Dashboard /></UserRoute>} />
            <Route path="/my-orders" element={<UserRoute><Dashboard /></UserRoute>} />
            <Route path="/my-bookings" element={<UserRoute><UserBookings /></UserRoute>} />
            <Route path="/my-repair-bookings" element={<UserRoute><MyRepairBookings /></UserRoute>} />
            <Route path="/inbox" element={<UserRoute><Inbox /></UserRoute>} />
            <Route path="/sell-inbox" element={<UserRoute><SellInbox /></UserRoute>} />
            <Route path="/payment-history" element={<UserRoute><PaymentHistory /></UserRoute>} />
            <Route path="/repair-payment/:repairId" element={<UserRoute><RepairPayment /></UserRoute>} />
            <Route path="/profile" element={<ProfileDashboard />} />
            <Route path="/profile-dashboard" element={<ProfileDashboard />} />
            <Route path="/profile-progress" element={<ProfileProgress />} />
            <Route path="/change-password" element={<ChangePassword />} />

            {/* Redirect unknown routes */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
};

export default App;
