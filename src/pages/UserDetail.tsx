import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Save,
  XCircle,
  Layers,
  Cctv,
  Users,
  Heart,
  Video,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { CommonHelper } from "../helper/helper";
import { CommonService } from "../service/commonservice.page";
import { User, UserRole, Department } from "../types/types";

const MODULE_PERMISSIONS = [
  {
    key: "master",
    label: "Master",
    description: "Branch, Block, Floor, Location",
    display_order: 1,
    icon: Layers,
  },
  {
    key: "camera",
    label: "Camera",
    description: "Camera, NVR",
    display_order: 2,
    icon: Cctv,
  },
  {
    key: "user",
    label: "User",
    description: "Users, User Roles",
    display_order: 3,
    icon: Users,
  },
  {
    key: "favourites",
    label: "Favourites",
    description: "Saved cameras",
    display_order: 4,
    icon: Heart,
  },
  {
    key: "record_view",
    label: "Record View",
    description: "Recorded footage",
    display_order: 5,
    icon: Video,
  },
];

const UserDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const udata = CommonHelper.GetUserData();
  const current_user_id = udata?.id;

  const isEdit = id !== "new";

  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    user_role_id: "",
  });

  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Check whether selected role is Super Admin
  const selectedRole = userRoles.find(
    (role) => String(role.id) === String(formData.user_role_id)
  );

  const isSuperAdmin = selectedRole?.name === "Super Admin";

  useEffect(() => {
    loadPageData();
  }, [id]);

  const loadPageData = async () => {
    try {
      setLoading(true);

      const results = await Promise.allSettled([
        CommonService.GetAll("/UserRoleList"),
        CommonService.GetAll("/DepartmentList"),
      ]);

      // User roles
      if (results[0].status === "fulfilled") {
        const rolesData = results[0].value;

        if (Array.isArray(rolesData)) {
          setUserRoles(rolesData);
        }
      } else {
        console.error("Failed to load user roles:", results[0].reason);
      }

      // Departments
      if (results[1].status === "fulfilled") {
        const deptsData = results[1].value;

        if (Array.isArray(deptsData)) {
          setDepartments(deptsData);
        }
      } else {
        console.error("Failed to load departments:", results[1].reason);
      }

      // Load user details when editing
      if (isEdit) {
        let userDetails: User | null = null;

        try {
          const response = await CommonService.GetById(
            id,
            "/UserById"
          );

          if (response && response.id) {
            userDetails = response;
          }
        } catch (e) {
          console.warn(
            "Direct retrieval failed. Falling back to UserList:",
            e
          );
        }

        if (!userDetails) {
          const allUsers = await CommonService.GetAll("/UserList");

          if (allUsers && Array.isArray(allUsers)) {
            userDetails =
              allUsers.find(
                (u: any) => String(u.id) === String(id)
              ) || null;
          }
        }

        if (userDetails) {
          const user: any = userDetails;

          setFormData({
            first_name: user.first_name || "",
            last_name: user.last_name || "",
            email: user.email || "",
            password: "",
            user_role_id: user.user_role_id || "",
          });

          // Load existing module permissions
          let permissionArr: string[] = [];

          if (Array.isArray(user.module_permissions)) {
            permissionArr = user.module_permissions.map(
              (permission: any) => {
                return typeof permission === "string"
                  ? permission
                  : permission.permission_key;
              }
            ).filter(Boolean);
          }

          setSelectedPermissions(permissionArr);

          // Load notification access
          if (user.notification) {
            let noteArr: any[] = [];

            try {
              if (typeof user.notification === "string") {
                noteArr = JSON.parse(user.notification);
              } else if (Array.isArray(user.notification)) {
                noteArr = user.notification;
              }
            } catch (e) {
              console.error(
                "Failed to parse user notification settings:",
                e
              );
            }

            const activeIds = noteArr
              .filter((n: any) => n && n.is_active)
              .map((n: any) => n.id);

            setSelectedDeptIds(activeIds);
          }
        } else {
          CommonHelper.ErrorToaster("User details not found");
          navigate("/user");
        }
      }
    } catch (error) {
      console.error("Error loading user detail page data:", error);
      CommonHelper.ErrorToaster("Failed to load page data");
    } finally {
      setLoading(false);
    }
  };

  // Toggle module permission
  const handlePermissionToggle = (permissionKey: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(permissionKey)
        ? prev.filter((key) => key !== permissionKey)
        : [...prev, permissionKey]
    );
  };

  // Toggle department
  const handleDeptToggle = (deptId: string) => {
    setSelectedDeptIds((prev) =>
      prev.includes(deptId)
        ? prev.filter((id) => id !== deptId)
        : [...prev, deptId]
    );
  };

  const handleSelectAllDepts = () => {
    if (selectedDeptIds.length === departments.length) {
      setSelectedDeptIds([]);
    } else {
      setSelectedDeptIds(departments.map((d) => d.id));
    }
  };

  const validateForm = () => {
    if (!formData.first_name.trim()) {
      CommonHelper.ErrorToaster("First Name is required");
      return false;
    }

    if (!formData.last_name.trim()) {
      CommonHelper.ErrorToaster("Last Name is required");
      return false;
    }

    if (!formData.email.trim()) {
      CommonHelper.ErrorToaster("Email is required");
      return false;
    }

    const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,4}$/i;

    if (!emailRegex.test(formData.email)) {
      CommonHelper.ErrorToaster("Please enter a valid email address");
      return false;
    }

    if (!isEdit && !formData.password) {
      CommonHelper.ErrorToaster("Password is required for new users");
      return false;
    }

    if (!isEdit && formData.password.length < 6) {
      CommonHelper.ErrorToaster(
        "Password must be at least 6 characters long"
      );
      return false;
    }

    if (!formData.user_role_id) {
      CommonHelper.ErrorToaster("Please select a User Role");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setSubmitting(true);

      const formattedNotifications = selectedDeptIds.map((deptId) => {
        const dept = departments.find((d) => d.id === deptId);

        return {
          id: deptId,
          name: dept ? dept.name : "Unknown",
          is_active: true,
        };
      });

      const payload: any = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        user_role_id: formData.user_role_id,
        notification: JSON.stringify(formattedNotifications),

        // Super Admin gets all access automatically
        module_permissions: isSuperAdmin
          ? []
          : selectedPermissions,
      };

      if (formData.password) {
        payload.password = formData.password;
      }

      let res;

      if (isEdit) {
        payload.id = id;
        res = await CommonService.CommonPut(payload, "/UserUpdate");
      } else {
        payload.created_by_id = current_user_id;
        res = await CommonService.CommonPost(payload, "/UserInsert");
      }

      if (res && res.Type === "S") {
        CommonHelper.SuccessToaster(
          res.Message ||
            `User successfully ${isEdit ? "updated" : "created"}`
        );

        navigate("/user");
      } else {
        CommonHelper.ErrorToaster(res?.Message || "Operation failed");
      }
    } catch (error) {
      console.error("Error saving user:", error);
      CommonHelper.ErrorToaster(
        "An error occurred while saving user data"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between bg-white dark:bg-black rounded-xl shadow-sm border border-gray-200 dark:border-[#191e3a] px-6 py-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white-light">
          {isEdit ? "Edit User" : "Add User"}
        </h2>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/user")}
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-800 text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            <Save size={16} />
            {submitting
              ? "Saving..."
              : isEdit
                ? "Update"
                : "Save"}
          </button>
        </div>
      </div>

      {/* User Details */}
      <div className="bg-white dark:bg-black rounded-xl shadow-sm border border-gray-200 dark:border-[#191e3a] p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
              First Name <span className="text-red-500">*</span>
            </label>

            <input
              type="text"
              value={formData.first_name}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  first_name: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700 dark:text-white-light dark:bg-black dark:border-white-light"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
              Last Name <span className="text-red-500">*</span>
            </label>

            <input
              type="text"
              value={formData.last_name}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  last_name: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700 dark:text-white-light dark:bg-black dark:border-white-light"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
              Email Address <span className="text-red-500">*</span>
            </label>

            <input
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  email: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700 dark:text-white-light dark:bg-black dark:border-white-light"
              required
            />
          </div>

          {!isEdit && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
                Password <span className="text-red-500">*</span>
              </label>

              <input
                type="password"
                placeholder="Enter secure password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    password: e.target.value,
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700 dark:text-white-light dark:bg-black dark:border-white-light"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-white-light mb-1">
              User Role <span className="text-red-500">*</span>
            </label>

            <select
              value={formData.user_role_id}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  user_role_id: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-700 dark:text-white-light dark:bg-black dark:border-white-light"
              required
            >
              <option value="">-- Select User Role --</option>

              {userRoles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

        </div>
      </div>

{/* Module Permissions */}
      <div className="bg-white dark:bg-black rounded-xl border border-gray-200 dark:border-[#191e3a] p-4">

        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-semibold text-gray-800 dark:text-white-light">
              Module Permissions
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Select modules this user can access.
            </p>
          </div>

          {!isSuperAdmin && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              {selectedPermissions.length} / {MODULE_PERMISSIONS.length} Selected
            </span>
          )}
        </div>

        {isSuperAdmin ? (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/20 px-3 py-3">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Super Admin has full access to all modules.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {MODULE_PERMISSIONS.map((permission) => {
              const isChecked = selectedPermissions.includes(permission.key);
              const Icon = permission.icon;

              return (
                <label
                  key={permission.key}
                  className={`flex flex-col gap-2 p-3 rounded-lg border cursor-pointer transition-all duration-150 ${
                    isChecked
                      ? "border-blue-500 bg-blue-50/70 dark:bg-blue-900/20"
                      : "border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon
                      size={19}
                      strokeWidth={1.8}
                      className={
                        isChecked
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-gray-400 dark:text-gray-500"
                      }
                    />

                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handlePermissionToggle(permission.key)}
                      aria-label={`${permission.label} permission`}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <p
                      className={`text-xs font-semibold ${
                        isChecked
                          ? "text-blue-700 dark:text-blue-400"
                          : "text-gray-700 dark:text-gray-200"
                      }`}
                    >
                      {permission.label}
                    </p>

                    <p className="text-[10px] leading-4 text-gray-500 dark:text-gray-400 mt-1">
                      {permission.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancel */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => navigate("/user")}
          disabled={submitting}
          className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors text-sm font-medium disabled:opacity-60"
        >
          <XCircle size={16} />
          Cancel
        </button>
      </div>

    </form>
  );
};

export default UserDetail;
