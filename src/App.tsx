import React, { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

// Page imports
import Login from "./pages/Login";
import PublicBooking from "./pages/PublicBooking";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Inventory from "./pages/Inventory";
import Invoices from "./pages/Invoices";
import Bookings from "./pages/Bookings";
import Reports from "./pages/Reports";
import Users from "./pages/Users";
import BackupRestore from "./pages/BackupRestore";
import SettingsPage from "./pages/Settings";
import PublicInvoice from "./pages/PublicInvoice";

import { api, getToken } from "./services/api";
import { User, Invoice, Booking, InventoryItem } from "./types";

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<"public" | "login" | "dashboard" | "public-invoice">("login");
  const [publicInvoiceId, setPublicInvoiceId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);

  // Shared state to allow cross-tab selected navigation triggers
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Shared Invoice Creator State to preserve draft across tabs
  const [invoiceDraftItems, setInvoiceDraftItems] = useState<any[]>([]);
  const [invoiceDraftHeader, setInvoiceDraftHeader] = useState<any>({
    customerName: "",
    customerMobile: "",
    bikeNumber: "",
    bikeModel: "",
    customerAddress: "",
    discountAmount: 0,
    paymentMethod: "cash",
    status: "paid",
  });
  const [isInvoiceCreating, setIsInvoiceCreating] = useState(false);

  const handleAddPartToInvoice = (item: InventoryItem) => {
    setIsInvoiceCreating(true);

    const price = Number(item.salePrice || 0);
    const existingIdx = invoiceDraftItems.findIndex((x) => x.type === "part" && x.itemId === item._id);
    if (existingIdx !== -1) {
      const updated = [...invoiceDraftItems];
      const curUnitPrice = Number(updated[existingIdx].unitPrice || 0);
      const curQty = (Number(updated[existingIdx].quantity) || 1) + 1;
      updated[existingIdx].quantity = curQty;
      updated[existingIdx].unitPrice = curUnitPrice;
      updated[existingIdx].totalPrice = curQty * curUnitPrice;
      setInvoiceDraftItems(updated);
    } else {
      setInvoiceDraftItems([
        ...invoiceDraftItems,
        {
          type: "part",
          itemId: item._id,
          name: item.partName || "Spare Part",
          quantity: 1,
          unitPrice: price,
          totalPrice: price,
        },
      ]);
    }

    // Automatically navigate to the invoices tab to compile
    setActiveTab("invoices");
  };

  useEffect(() => {
    // Check for public invoice parameter first
    const params = new URLSearchParams(window.location.search);
    const pubInvId = params.get("publicInvoice");
    if (pubInvId) {
      setPublicInvoiceId(pubInvId);
      setCurrentView("public-invoice");
      setLoading(false);
      return;
    }

    // Check for direct Customer Service Booking Site route
    if (params.get("booking") === "true" || params.get("page") === "booking") {
      setCurrentView("public");
      setLoading(false);
      return;
    }

    // Attempt silent check if token is present
    const checkToken = async () => {
      const token = getToken();
      if (token) {
        try {
          const profile = await api.auth.getProfile();
          setCurrentUser(profile.user);
          setCurrentView("dashboard");
          
          // Align default starting tabs based on role permissions
          if (profile.user.role === "invoice_user") {
            setActiveTab("customers");
          } else {
            setActiveTab("dashboard");
          }
        } catch {
          // Token dead or expired
          api.auth.logout();
        }
      }
      setLoading(false);
    };

    checkToken();

    // Global listener for session expiry events
    const handleAuthFailure = () => {
      setCurrentUser(null);
      setCurrentView("login");
    };

    window.addEventListener("auth-failed", handleAuthFailure);
    return () => {
      window.removeEventListener("auth-failed", handleAuthFailure);
    };
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentView("dashboard");
    if (user.role === "invoice_user") {
      setActiveTab("customers");
    } else {
      setActiveTab("dashboard");
    }
  };

  const handleLogout = () => {
    api.auth.logout();
    setCurrentUser(null);
    setCurrentView("login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center">
        <p className="text-amber-500 font-mono text-xs font-bold tracking-widest animate-pulse">
          BOOTING PREM AUTO SERVICE CENTER ERP...
        </p>
      </div>
    );
  }

  // Route/Tab switcher logic
  const renderTabContent = () => {
    const role = currentUser?.role || "invoice_user";

    switch (activeTab) {
      case "dashboard":
        return (
          <Dashboard 
            setActiveTab={setActiveTab} 
            setSelectedInvoice={setSelectedInvoice}
            setSelectedBooking={setSelectedBooking}
          />
        );
      case "bookings":
        return (
          <Bookings 
            role={role}
            selectedBooking={selectedBooking}
            setSelectedBooking={setSelectedBooking}
          />
        );
      case "invoices":
        return (
          <Invoices 
            role={role}
            selectedInvoice={selectedInvoice}
            setSelectedInvoice={setSelectedInvoice}
            isCreating={isInvoiceCreating}
            setIsCreating={setIsInvoiceCreating}
            billHeader={invoiceDraftHeader}
            setBillHeader={setInvoiceDraftHeader}
            billItems={invoiceDraftItems}
            setBillItems={setInvoiceDraftItems}
          />
        );
      case "customers":
        return <Customers role={role} />;
      case "inventory":
        return (
          <Inventory 
            role={role} 
            onAddPartToInvoice={handleAddPartToInvoice}
          />
        );
      case "reports":
        return <Reports />;
      case "users":
        return <Users />;
      case "backup":
        return <BackupRestore />;
      case "settings":
        return <SettingsPage />;
      default:
        return <Customers role={role} />;
    }
  };

  // Render Public Invoice Page
  if (currentView === "public-invoice" && publicInvoiceId) {
    return <PublicInvoice invoiceId={publicInvoiceId} />;
  }

  // Render Public Customer Service Booking Page
  if (currentView === "public") {
    return (
      <PublicBooking 
        onGoToLogin={() => setCurrentView("login")} 
      />
    );
  }

  // Render Login Page
  if (currentView === "login") {
    return (
      <Login 
        onLoginSuccess={handleLoginSuccess}
        onGoToPublicBooking={() => setCurrentView("public")}
      />
    );
  }

  // Render Dashboard ERP panel (Authenticated operator space with Route Protection Guard)
  if (currentView === "dashboard" && (!currentUser || !getToken())) {
    return (
      <Login 
        onLoginSuccess={handleLoginSuccess}
        onGoToPublicBooking={() => setCurrentView("public")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col overflow-hidden selection:bg-amber-500/20 selection:text-amber-300">
      <Navbar user={currentUser} onLogout={handleLogout} />
      
      <div className="flex flex-row flex-1 h-[calc(100vh-4rem)] overflow-hidden">
        <Sidebar 
          role={currentUser?.role || "invoice_user"} 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
        />
        
        <main className="flex-1 bg-slate-950 flex flex-col overflow-hidden">
          {renderTabContent()}
        </main>
      </div>
    </div>
  );
}
