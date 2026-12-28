import Cameras from "../pages/Cameras";
import NVR from "../pages/NVR";
import AppSettings from "../pages/AppSetting";
import Blocks from "../pages/Blocks";
import Floors from "../pages/Floors";
import Section from "../pages/Section";
import Student from "../pages/Student";
import NewLogin from "../pages/NewLogin";
import Dashboard from "../pages/Dashboard";
import ProtectedRoute from "../pages/ProtectedRoute";
import AttendanceDetails from "../pages/AttendanceDetails";
import Category from "../pages/Category";
import Department from "../pages/Department";
import Designation from "../pages/Designation";
import Person from "../pages/Person";
import HealthCheck from "../pages/healthchecx";
import Session from "../pages/session";
import StaffFootprint from "../pages/StaffFootprint";
import LiveAttendance from "../pages/LiveAttendance-1";
import UserRoles from "../pages/UserRole";
import Users from "../pages/Users";
import UserDetail from "../pages/UserDetail";
import CameraGroup from "../pages/CameraGroup";
import CameraGroupForm from "../pages/CameraGroupForm";
import Branches from "../pages/Branch";
import Locations from "../pages/Location";
import Manufacturers from "../pages/Manufacturer";
import FavouriteCameras from "../pages/FavouriteCameras";
import RecordViews from "../pages/RecordViews";


const routes = [
    // Login
    {
        path: "/",
        element: <NewLogin />,
        layout: "blank",
    },

    // Dashboard
    {
        path: "/dashboard",
        element: (
            <ProtectedRoute>
                <Dashboard />
            </ProtectedRoute>
        ),
        layout: "default",
    },

    // Live Attendance
    {
        path: "/live-attendance",
        element: (
            <ProtectedRoute>
                <LiveAttendance />
            </ProtectedRoute>
        ),
        layout: "blank",
    },

    // ==========================================
    // MASTER MODULE
    // Permission: master
    // ==========================================

    {
        path: "/branch",
        element: (
            <ProtectedRoute permission="master">
                <Branches />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/block",
        element: (
            <ProtectedRoute permission="master">
                <Blocks />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/floor",
        element: (
            <ProtectedRoute permission="master">
                <Floors />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/location",
        element: (
            <ProtectedRoute permission="master">
                <Locations />
            </ProtectedRoute>
        ),
        layout: "default",
    },

    // ==========================================
    // MANUFACTURER
    // Super Admin only
    // ==========================================

    {
        path: "/manufacturer",
        element: (
            <ProtectedRoute superAdminOnly>
                <Manufacturers />
            </ProtectedRoute>
        ),
        layout: "default",
    },

    // ==========================================
    // CAMERA MODULE
    // Permission: camera
    // ==========================================

    {
        path: "/camera",
        element: (
            <ProtectedRoute permission="camera">
                <Cameras />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/nvr",
        element: (
            <ProtectedRoute permission="camera">
                <NVR />
            </ProtectedRoute>
        ),
        layout: "default",
    },

    {
    path: "/favorite-camera",
    element: (
        <ProtectedRoute permission="favourites">
            <FavouriteCameras />
        </ProtectedRoute>
    ),
    layout: "default",
},
{
    path: "/record-view",
    element: (
        <ProtectedRoute permission="record_view">
            <RecordViews />
        </ProtectedRoute>
    ),
    layout: "default",
},
    {
        path: "/camera-group",
        element: (
            <ProtectedRoute permission="camera">
                <CameraGroup />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/camera-group/add",
        element: (
            <ProtectedRoute permission="camera">
                <CameraGroupForm />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/camera-group/edit/:id",
        element: (
            <ProtectedRoute permission="camera">
                <CameraGroupForm />
            </ProtectedRoute>
        ),
        layout: "default",
    },

    // ==========================================
    // FAVOURITES MODULE
    // Permission: favourites
    // ==========================================

    {
        path: "/favorite-camera",
        element: (
            <ProtectedRoute permission="favourites">
                <FavouriteCameras />
            </ProtectedRoute>
        ),
        layout: "default",
    },

    // ==========================================
    // USER MODULE
    // Permission: user
    // ==========================================

    {
        path: "/user",
        element: (
            <ProtectedRoute permission="user">
                <Users />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/user/:id",
        element: (
            <ProtectedRoute permission="user">
                <UserDetail />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/user-role",
        element: (
            <ProtectedRoute permission="user">
                <UserRoles />
            </ProtectedRoute>
        ),
        layout: "default",
    },

    // ==========================================
    // OTHER AUTHENTICATED PAGES
    // No module permission assigned yet
    // ==========================================

    {
        path: "/section",
        element: (
            <ProtectedRoute>
                <Section />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/student",
        element: (
            <ProtectedRoute>
                <Student />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/attendance",
        element: (
            <ProtectedRoute>
                <AttendanceDetails />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/category",
        element: (
            <ProtectedRoute>
                <Category />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/department",
        element: (
            <ProtectedRoute>
                <Department />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/designation",
        element: (
            <ProtectedRoute>
                <Designation />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/employee",
        element: (
            <ProtectedRoute>
                <Person />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/healthcheck",
        element: (
            <ProtectedRoute>
                <HealthCheck />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/appSettings",
        element: (
            <ProtectedRoute>
                <AppSettings />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/employee-footprint",
        element: (
            <ProtectedRoute>
                <StaffFootprint />
            </ProtectedRoute>
        ),
        layout: "default",
    },
    {
        path: "/session",
        element: (
            <ProtectedRoute>
                <Session />
            </ProtectedRoute>
        ),
        layout: "default",
    },
];

export { routes };
