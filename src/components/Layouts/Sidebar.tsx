import PerfectScrollbar from "react-perfect-scrollbar";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { toggleSidebar } from "../../store/themeConfigSlice";
import AnimateHeight from "react-animate-height";
import { IRootState } from "../../store";
import { useState, useEffect } from "react";
import IconCaretsDown from "../Icon/IconCaretsDown";
import IconCaretDown from "../Icon/IconCaretDown";
import IconMenuDashboard from "../Icon/Menu/IconMenuDashboard";
import IconMinus from "../Icon/IconMinus";
import IconMenuChat from "../Icon/Menu/IconMenuChat";
import IconMenuMailbox from "../Icon/Menu/IconMenuMailbox";
import IconMenuTodo from "../Icon/Menu/IconMenuTodo";
import IconMenuNotes from "../Icon/Menu/IconMenuNotes";
import IconMenuScrumboard from "../Icon/Menu/IconMenuScrumboard";
import IconMenuContacts from "../Icon/Menu/IconMenuContacts";
import IconMenuInvoice from "../Icon/Menu/IconMenuInvoice";
import IconMenuCalendar from "../Icon/Menu/IconMenuCalendar";
import IconMenuComponents from "../Icon/Menu/IconMenuComponents";
import IconMenuElements from "../Icon/Menu/IconMenuElements";
import IconMenuCharts from "../Icon/Menu/IconMenuCharts";
import IconMenuWidgets from "../Icon/Menu/IconMenuWidgets";
import IconMenuFontIcons from "../Icon/Menu/IconMenuFontIcons";
import IconMenuDragAndDrop from "../Icon/Menu/IconMenuDragAndDrop";
import IconMenuTables from "../Icon/Menu/IconMenuTables";
import IconMenuDatatables from "../Icon/Menu/IconMenuDatatables";
import IconMenuForms from "../Icon/Menu/IconMenuForms";
import IconMenuUsers from "../Icon/Menu/IconMenuUsers";
import IconMenuPages from "../Icon/Menu/IconMenuPages";
import IconMenuAuthentication from "../Icon/Menu/IconMenuAuthentication";
import IconMenuDocumentation from "../Icon/Menu/IconMenuDocumentation";
import {
  Blocks,
  Building2,
  Factory,
  Layers,
  MapPin,
  Router,
  Cctv,
  ChevronDown,
  LayoutDashboard,
  Heart,
  Video
} from "lucide-react";
import IconUsers from "../Icon/IconUsers";
import IconSettings from "../Icon/IconSettings";
import { CommonHelper } from "../../helper/helper";
import IconLogout from "../Icon/IconLogout";
import { CommonService } from "../../service/commonservice.page";
import IconUsersGroup from "../Icon/IconUsersGroup";

const Sidebar = () => {
  const navigate = useNavigate();
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [userManagementOpen, setUserManagementOpen] = useState(false); const udata = CommonHelper.GetUserData();
  const user_id = udata?.id;
  // console.log('checking from side bar: ',user_id)
  // if (!user_id) navigate("/");
  const user_role = udata?.user_role?.name;
  const isSuperAdmin = user_role === "Super Admin";

  // Login API returns module_permissions as an array of permission keys.
  // Also support object entries in case the API returns permission records.
  const modulePermissions: string[] = Array.isArray(udata?.module_permissions)
    ? udata.module_permissions
        .map((permission: any) =>
          typeof permission === "string"
            ? permission
            : permission?.permission_key
        )
        .filter((permission: any): permission is string =>
          typeof permission === "string"
        )
    : [];

  const hasPermission = (permission: string) =>
    isSuperAdmin || modulePermissions.includes(permission);

  const canViewMaster = hasPermission("master");
  const canViewCamera = hasPermission("camera");
  const canViewUsers = hasPermission("user");
  const canViewFavourites = hasPermission("favourites");
  const canViewRecordView = hasPermission("record_view");
  const [currentMenu, setCurrentMenu] = useState<string>("");
  const [errorSubMenu, setErrorSubMenu] = useState(false);

  // console.log("checking data from sidebar: ", user_id, user_role);

  const themeConfig = useSelector((state: IRootState) => state.themeConfig);
  const semidark = useSelector(
    (state: IRootState) => state.themeConfig.semidark
  );
  const dark_theme = themeConfig.isDarkMode;
  const location = useLocation();
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const toggleMenu = (value: string) => {
    setCurrentMenu((oldValue: string) => {
      return oldValue === value ? "" : value;
    });
  };

  useEffect(() => {
    const selector = document.querySelector(
      '.sidebar ul a[href="' + window.location.pathname + '"]'
    );
    if (selector) {
      selector.classList.add("active");
      const ul: any = selector.closest("ul.sub-menu");
      if (ul) {
        let ele: any =
          ul.closest("li.menu").querySelectorAll(".nav-link") || [];
        if (ele.length) {
          ele = ele[0];
          setTimeout(() => {
            ele.click();
          });
        }
      }
    }
  }, []);

  useEffect(() => {
    if (window.innerWidth < 1024 && themeConfig.sidebar) {
      dispatch(toggleSidebar());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  useEffect(() => {
    setDashboardOpen(false);
    setUserManagementOpen(false);
  }, [location.pathname]);

  const logout = async () => {
    try {
      const logData = await CommonService.GetAll(`/UserLogout/${user_id}`);
      // console.log("logout data: ", logData);
      if (logData.Type == "S") CommonHelper.SuccessToaster(logData.Message);
      else CommonHelper.ErrorToaster(logData.Message);
    } catch (error) {
      console.error("Error signing out:", error);
      CommonHelper.ErrorToaster("Error signing out");
      // alert("An error occurred");
    } finally {
      CommonHelper.ClearLocalStorage();
      navigate("/");
    }
  };

  // console.log('themeConfig: ',themeConfig);
  return (
    <div className={semidark ? "dark" : ""}>
      <nav
        className={`sidebar fixed min-h-screen h-full top-0 bottom-0 w-[260px] shadow-[5px_0_25px_0_rgba(94,92,154,0.1)] z-50 transition-all duration-300 ${semidark ? "text-white-dark" : ""
          }`}
      >
        <div className="bg-white dark:bg-black h-full flex flex-col justify-between overflow-hidden">
          <div className="flex justify-between items-center px-4 py-3 flex-none border-b border-gray-100 dark:border-gray-800/40">
            <NavLink to="/dashboard" className="main-logo flex items-center shrink-0">
              <img
                className="w-11-5 ml-[5px] flex-none cursor-pointer"
                src={
                  dark_theme
                    ? "/assets/images/logo_new.jpeg"
                    : "/assets/images/logo_new.jpeg"
                }
                alt="logo"
              />
              {/* <span className="text-2xl ltr:ml-1.5 rtl:mr-1.5 font-semibold align-middle lg:inline dark:text-white-light">{t('VRISTO')}</span> */}
            </NavLink>

            <button
              type="button"
              className="collapse-icon w-8 h-8 rounded-full flex items-center hover:bg-gray-500/10 dark:hover:bg-dark-light/10 dark:text-white-light transition duration-300 rtl:rotate-180"
              onClick={() => dispatch(toggleSidebar())}
            >
              <IconCaretsDown className="m-auto rotate-90" />
            </button>
          </div>
          <PerfectScrollbar className="h-[calc(100vh-140px)] flex-1 min-h-0 relative">
            <ul className="relative font-semibold space-y-0.5 p-4 py-2 pb-6">
              {/* <h2 className="py-3 px-7 flex items-center uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] -mx-4 mb-1">
                <IconMinus className="w-4 h-5 flex-none hidden" />
                <span>Administration</span>
              </h2> */}

              <li className="menu nav-item">
                {/* Dashboard Header */}
                <button
                  type="button"
                  onClick={() => setDashboardOpen(!dashboardOpen)}
                  className="nav-link group w-full flex items-center justify-between"
                >
                  <div className="flex items-center">
                    <LayoutDashboard className="group-hover:!text-primary shrink-0" />
                    <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                      Dashboard
                    </span>
                  </div>

                  <ChevronDown
                    className={`text-gray-500 transition-transform ${dashboardOpen ? "rotate-180" : ""
                      }`}
                  />
                </button>

                {/* Sub Menu */}
                <ul
                  className={`mt-1 pl-6 space-y-1 overflow-hidden transition-all duration-300 ${dashboardOpen ? "max-h-40" : "max-h-0"
                    }`}
                >
                  {/* Attendance System */}
                  {/* <li>
                    <NavLink
                      to="/dashboard"
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all ${isActive
                          ? "bg-gray-200 text-gray-600  dark:bg-gray-700"
                          : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                        }`
                      }
                    >
                      <span className="w-2 h-2 rounded-full bg-current"></span>
                      Attendance
                    </NavLink>
                  </li> */}
                  {/* Health Check */}
                  <li>
                    <NavLink
                      to="/healthcheck"
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all ${isActive
                          ? "bg-gray-200 text-gray-600  dark:bg-gray-700"
                          : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                        }`
                      }
                    >
                      <span className="w-2 h-2 rounded-full bg-current"></span>
                      Health Check
                    </NavLink>
                  </li>
                </ul>
              </li>

              {canViewUsers && (
              <li className="menu nav-item">
                {/* User Management */}
                <button
                  type="button"
                  onClick={() => setUserManagementOpen(!userManagementOpen)}
                  className="nav-link group w-full flex items-center justify-between"
                >
                  <div className="flex items-center">
                    <IconUsersGroup className="group-hover:!text-primary shrink-0" />
                    <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                      User Management
                    </span>
                  </div>

                  <ChevronDown
                    className={`text-gray-500 transition-transform ${userManagementOpen ? "rotate-180" : ""
                      }`}
                  />
                </button>

                {/* Sub Menu */}
                <ul
                  className={`mt-1 pl-6 space-y-1 overflow-hidden transition-all duration-300 ${userManagementOpen ? "max-h-40" : "max-h-0"
                    }`}
                >
                  {/* User Role */}
                  <li>
                    <NavLink
                      to="/user-role"
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all ${isActive
                          ? "bg-gray-200 text-gray-600  dark:bg-gray-700"
                          : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                        }`
                      }
                    >
                      <span className="w-2 h-2 rounded-full bg-current"></span>
                      User Role
                    </NavLink>
                  </li>
                  {/* User */}
                  <li>
                    <NavLink
                      to="/user"
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-all ${isActive
                          ? "bg-gray-200 text-gray-600  dark:bg-gray-700"
                          : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                        }`
                      }
                    >
                      <span className="w-2 h-2 rounded-full bg-current"></span>
                      User
                    </NavLink>
                  </li>
                </ul>
              </li>
              )}

              {canViewFavourites && (
                <li className="menu nav-item">
                    <NavLink to="/favorite-camera" className="nav-link group">
                        <div className="flex items-center">
                            <Heart className="group-hover:!text-primary shrink-0" />
                            <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                Favourites
                            </span>
                        </div>
                    </NavLink>
                </li>
            )}

            {canViewRecordView && (
                <li className="menu nav-item">
                    <NavLink to="/record-view" className="nav-link group">
                        <div className="flex items-center">
                            <Video className="group-hover:!text-primary shrink-0" />
                            <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                Record View
                            </span>
                        </div>
                    </NavLink>
                </li>
            )}

              {canViewMaster && (
                <li className="menu nav-item">
                    <NavLink to="/branch" className="nav-link group">
                    <div className="flex items-center">
                        <Building2 className="group-hover:!text-primary shrink-0" />
                        <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        Branch
                        </span>
                    </div>
                    </NavLink>
                </li>
                )}
              {canViewMaster && (
                <li className="menu nav-item">
                  <NavLink to="/block" className="nav-link group">
                    <div className="flex items-center">
                      <Blocks className="group-hover:!text-primary shrink-0" />
                      <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        Block
                      </span>
                    </div>
                  </NavLink>
                </li>
              )}
              {canViewMaster && (
                <li className="menu nav-item">
                  <NavLink to="/floor" className="nav-link group">
                    <div className="flex items-center">
                      <Layers className="group-hover:!text-primary shrink-0" />
                      <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        Floor
                      </span>
                    </div>
                  </NavLink>
                </li>
              )}
                {canViewMaster && (
                <li className="menu nav-item">
                    <NavLink to="/location" className="nav-link group">
                    <div className="flex items-center">
                        <MapPin className="group-hover:!text-primary shrink-0" />
                        <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        Location
                        </span>
                    </div>
                    </NavLink>
                </li>
                )}

            {isSuperAdmin && (
                <li className="menu nav-item">
                    <NavLink to="/manufacturer" className="nav-link group">
                    <div className="flex items-center">
                        <Factory className="group-hover:!text-primary shrink-0" />
                        <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        Manufacturer
                        </span>
                    </div>
                    </NavLink>
                </li>
                )}
              {canViewCamera && (
                <li className="menu nav-item">
                  <NavLink to="/nvr" className="nav-link group">
                    <div className="flex items-center">
                      <Router className="group-hover:!text-primary shrink-0" />
                      <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        NVR
                      </span>
                    </div>
                  </NavLink>
                </li>
              )}
              {canViewCamera && (
                <li className="menu nav-item">
                  <NavLink to="/camera" className="nav-link group">
                    <div className="flex items-center">
                      <Cctv className="group-hover:!text-primary shrink-0" />
                      <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        Camera
                      </span>
                    </div>
                  </NavLink>
                </li>
              )}
            

              {/* {user_role == "Super Admin" && (
                <li className="menu nav-item">
                  <NavLink to="/camera-group" className="nav-link group">
                    <div className="flex items-center">
                      <LucideSwitchCamera className="group-hover:!text-primary shrink-0" />
                      <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                        Camera Group
                      </span>
                    </div>
                  </NavLink>
                </li>
              )} */}

              {/* <li className="menu nav-item">
                <NavLink to="/student" className="nav-link group">
                  <div className="flex items-center">
                    <User className="group-hover:!text-primary shrink-0" />
                    <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                      Student
                    </span>
                  </div>
                </NavLink>
              </li> */}
              {/* <li className="menu nav-item">
                <NavLink to="/employee-footprint" className="nav-link group">
                  <div className="flex items-center">
                    <Footprints className="group-hover:!text-primary shrink-0" />
                    <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                      Employee Footprint
                    </span>
                  </div>
                </NavLink>
              </li> */}
              {/* <li className="menu nav-item">
                <NavLink to="/attendance" className="nav-link group">
                  <div className="flex items-center">
                    <BookUser className="group-hover:!text-primary shrink-0" />
                    <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                      Attendance Details
                    </span>
                  </div>
                </NavLink>
              </li> */}
              {/* <li className="menu nav-item">
                <NavLink to="/session" className="nav-link group">
                  <div className="flex items-center">
                    <Settings className="group-hover:!text-primary shrink-0" />
                    <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                      Session
                    </span>
                  </div>
                </NavLink>
              </li> */}

              {/* <li className="menu nav-item">
                <NavLink to="/appSettings" className="nav-link group">
                  <div className="flex items-center">
                    <Settings className="group-hover:!text-primary shrink-0" />
                    <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                      App Settings
                    </span>
                  </div>
                </NavLink>
              </li> */}

            </ul>
          </PerfectScrollbar>

          {/* Docked Sign Out Button */}
          <div className="p-3 border-t border-gray-100 dark:border-gray-800 flex-none bg-white dark:bg-black">
            <button
              type="button"
              onClick={logout}
              className="nav-link group w-full flex items-center justify-start p-2.5 rounded-md hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 transition-colors"
            >
              <div className="flex items-center">
                <IconLogout className="group-hover:!text-red-600 dark:group-hover:!text-red-400 shrink-0 rotate-90" />
                <span className="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] group-hover:!text-red-600 dark:group-hover:!text-red-400 font-semibold">
                  Sign Out
                </span>
              </div>
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
};

export default Sidebar;