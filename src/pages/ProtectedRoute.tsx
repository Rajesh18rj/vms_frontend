import React from "react";
import { CommonHelper } from "../helper/helper";
import { Navigate } from "react-router-dom";

interface ProtectedRouteProps {
    children: React.ReactNode;
    permission?: string;
    superAdminOnly?: boolean;
}

const ProtectedRoute = ({
    children,
    permission,
    superAdminOnly = false,
}: ProtectedRouteProps) => {

    const user = CommonHelper.GetLocalStorage(
        CommonHelper.UserStorageName,
        true
    );

    // Authentication check
    if (!user?.api_token) {
        return <Navigate to="/" replace />;
    }

    const userRole = user?.user_role?.name;
    const isSuperAdmin = userRole === "Super Admin";

    // Super Admin-only pages
    if (superAdminOnly && !isSuperAdmin) {
        return <Navigate to="/dashboard" replace />;
    }

    // Super Admin can access every permission-protected page
    if (isSuperAdmin) {
        return <>{children}</>;
    }

    // Extract permission keys
    const modulePermissions: string[] = Array.isArray(
        user?.module_permissions
    )
        ? user.module_permissions
            .map((item: any) =>
                typeof item === "string"
                    ? item
                    : item?.permission_key
            )
            .filter((item: any): item is string =>
                typeof item === "string"
            )
        : [];

    // Permission check
    if (permission && !modulePermissions.includes(permission)) {
        return <Navigate to="/dashboard" replace />;
    }

    return <>{children}</>;
};

export default ProtectedRoute;
