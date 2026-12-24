import { lazy } from "react";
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
// import LiveAttendance from "../pages/LiveAttendance";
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




const Index = lazy(() => import("../pages/Index"));

const routes = [
  // dashboard
  {
    path: "/",
    element: <NewLogin />,
    layout: "blank",
  },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    ),
    layout: "default",
  },
  {
    path: "/live-attendance",
    element: (
      <ProtectedRoute>
        <LiveAttendance />
      </ProtectedRoute>
    ),
    layout: "blank",
  },
  {
  path: "/branch",
  element: (
    <ProtectedRoute>
      <Branches />
    </ProtectedRoute>
  ),
  layout: "default",
},
{
    path: "/floor",
    element: (
        <ProtectedRoute>
            <Floors />
        </ProtectedRoute>
    ),
    layout: "default",
},
{
  path: "/location",
  element: (
    <ProtectedRoute>
      <Locations />
    </ProtectedRoute>
  ),
  layout: "default",
},

{
  path: "/manufacturer",
  element: (
    <ProtectedRoute>
      <Manufacturers />
    </ProtectedRoute>
  ),
  layout: "default",
},

{
  path: "/nvr",
  element: (
    <ProtectedRoute>
      <NVR />
    </ProtectedRoute>
  ),
  layout: "default",
},


  {
    path: "/camera",
    element: (
      <ProtectedRoute>
        <Cameras />
      </ProtectedRoute>
    ),
    layout: "default",
  },

    {
    path: "/favorite-camera",
    element: (
      <ProtectedRoute>
        <FavouriteCameras />
      </ProtectedRoute>
    ),
    layout: "default",
  },
  {
    path: "/nvr",
    element: (
      <ProtectedRoute>
        <NVR />
      </ProtectedRoute>
    ),
    layout: "default",
  },

  {
    path: "/block",
    element: (
      <ProtectedRoute>
        <Blocks />
      </ProtectedRoute>
    ),
    layout: "default",
  },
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
  }, {
    path: "/category",
    element: (
      <ProtectedRoute>
        <Category />
      </ProtectedRoute>
    ),
    layout: "default",
  }, {
    path: "/department",
    element: (
      <ProtectedRoute>
        <Department />
      </ProtectedRoute>
    ),
    layout: "default",
  }, {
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
    path: "/camera-group",
    element: (
      <ProtectedRoute>
        <CameraGroup />
      </ProtectedRoute>
    ),
    layout: "default",
  },
  {
    path: "/camera-group/add",
    element: (
      <ProtectedRoute>
        <CameraGroupForm />
      </ProtectedRoute>
    ),
    layout: "default",
  },
  {
    path: "/camera-group/edit/:id",
    element: (
      <ProtectedRoute>
        <CameraGroupForm />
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

  {
    path: "/user-role",
    element: (
      <ProtectedRoute>
        <UserRoles />
      </ProtectedRoute>
    ),
    layout: "default",
  },
  {
    path: "/user",
    element: (
      <ProtectedRoute>
        <Users />
      </ProtectedRoute>
    ),
    layout: "default",
  },
  {
    path: "/user/:id",
    element: (
      <ProtectedRoute>
        <UserDetail />
      </ProtectedRoute>
    ),
    layout: "default",
  },
];

export { routes };


