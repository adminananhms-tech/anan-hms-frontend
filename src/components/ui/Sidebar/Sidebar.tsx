import React from "react";
import styles from "./Sidebar.module.css";
import {
  LayoutDashboard,
  Users,
  Calendar,
  Layers,
  Activity,
  ClipboardList,
  LogOut,
  Stethoscope,
  CreditCard,
} from "lucide-react";

interface SidebarProps {
  currentPath?: string;
  userName?: string;
  userRole?: string;
  clinicName?: string;
  onLogout?: () => void;
  onNavigate?: (path: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPath = "/dashboard",
  userName = "Dr. Alex Mercer",
  userRole = "Clinic Admin",
  clinicName = "Apex Medical Center",
  onLogout,
  onNavigate,
}) => {
  const menuItems = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
    { label: "Patients", icon: Users, path: "/patients" },
    { label: "Appointments", icon: Calendar, path: "/appointments" },
    { label: "Queue", icon: Layers, path: "/queue" },
    { label: "Consultations", icon: Activity, path: "/consultations" },
    { label: "Prescriptions", icon: ClipboardList, path: "/prescriptions" },
    { label: "Billing", icon: CreditCard, path: "/billing" },
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logoContainer}>
        <Stethoscope size={24} color="var(--primary)" />
        <div className={styles.userInfo}>
          <span className={styles.logoText}>Antigravity Med</span>
          <span className={styles.userRole}>{clinicName}</span>
        </div>
      </div>

      <nav className={styles.nav}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPath === item.path;
          return (
            <button
              key={item.path}
              onClick={() => onNavigate && onNavigate(item.path)}
              className={`${styles.navLink} ${isActive ? styles.active : ""}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <div className={styles.userInfo}>
          <span className={styles.userName}>{userName}</span>
          <span className={styles.userRole}>{userRole}</span>
        </div>
        <button
          className={styles.logoutBtn}
          onClick={onLogout}
          title="Sign Out"
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
};
