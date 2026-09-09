"use client";

import React from "react";
import { ProtectedRoute } from "@/components/common/ProtectedRoute";
import { Permission } from "@clinic-management/types";
import { RolesPermissionsManager } from "@/components/settings/RolesPermissionsManager";

export default function PermissionsSettingsPage() {
  return (
    <ProtectedRoute permission={Permission.CLINIC_SETTINGS}>
      <RolesPermissionsManager />
    </ProtectedRoute>
  );
}
