import React, { Fragment, useEffect, useState } from "react";
import { Filter, X, Eye, Users, UserCheck, UserX, XCircle } from "lucide-react";
import { CommonService } from "../service/commonservice.page";
import { Tab } from "@headlessui/react";
import noImage from "../../public/assets/images/noImg.png";
import moment from "moment";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CountItem {
  gender_staff: number;
  present_staff: number;
  absent_staff: number;
}

interface TotalCountItem {
  total_staff: number;
  total_present_staff: number;
  total_absent_staff: number;
}

interface StaffItem {
  id: string;
  name: string;
  email: string;
  mobile_number: string;
  address: string;
  register_number: string;
  gender: string;
  image: string | null;
  department_name: string;
  designation_name: string | null;
  present?: number | string;
}

interface StaffDetail {
  asset_no?: string;
  model_name: string;
  type: "in" | "out";
  datatime: string;
}

interface DashboardResponse {
  count: CountItem[];
  Totalcount: TotalCountItem[];
  data: StaffItem[];
}

interface FilterOption {
  id: string;
  name: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const REFRESH_TIME = 3 * 60;

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

const selectCls =
  "w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg " +
  "focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-600 dark:text-gray-200 " +
  "bg-white dark:bg-gray-800 text-sm";

// ─── Count Card ───────────────────────────────────────────────────────────────

const CountCard = ({
  icon,
  iconBg,
  value,
  label,
}: {
  icon: React.ReactNode;
  iconBg: string;
  value: number;
  label: string;
}) => (
  <div className="flex-1 min-w-[160px] bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-md p-4 flex items-center gap-4 justify-between">
    <div className={`${iconBg} rounded-full p-3`}>{icon}</div>
    <div>
      <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
        {value}
      </div>
      <div className="text-gray-600 dark:text-gray-300 text-sm">{label}</div>
    </div>
  </div>
);

// ─── Filter Badge ─────────────────────────────────────────────────────────────

const FilterBadge = ({
  dot,
  label,
  value,
  colorCls,
}: {
  dot: string;
  label: string;
  value: string;
  colorCls: string;
}) => (
  <span
    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${colorCls}`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
    {label}: {value}
  </span>
);

// ─── Pagination helper: builds the "1 2 3 4 ... 15" style page list ───────────

const getPageNumbers = (current: number, total: number): (number | "...")[] => {
  const delta = 3;
  const range: number[] = [];
  const rangeWithDots: (number | "...")[] = [];
  let last: number | undefined;

  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
      range.push(i);
    }
  }

  for (const i of range) {
    if (last !== undefined) {
      if (i - last === 2) {
        rangeWithDots.push(last + 1);
      } else if (i - last !== 1) {
        rangeWithDots.push("...");
      }
    }
    rangeWithDots.push(i);
    last = i;
  }

  return rangeWithDots;
};

// ─── Pagination Bar ────────────────────────────────────────────────────────────

const PaginationBar = ({
  totalEntries,
  pageSize,
  currentPage,
  onPageSizeChange,
  onPageChange,
}: {
  totalEntries: number;
  pageSize: number;
  currentPage: number;
  onPageSizeChange: (size: number) => void;
  onPageChange: (page: number) => void;
}) => {
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));
  const startEntry = totalEntries === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endEntry = Math.min(currentPage * pageSize, totalEntries);
  const pages = getPageNumbers(currentPage, totalPages);

  const pageBtnCls = (active: boolean, disabled?: boolean) =>
    `min-w-[36px] h-9 px-2 rounded-lg border text-sm font-medium transition-colors flex items-center justify-center
    ${active
      ? "border-blue-500 text-blue-600 dark:text-blue-400 dark:border-blue-400"
      : disabled
        ? "border-gray-200 dark:border-gray-700 text-gray-300 dark:text-gray-600 cursor-not-allowed"
        : "border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
    }`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-4">
      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
        <span>Show</span>
        <select
          className="px-2 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
        <span>entries</span>
        <span className="ml-2">
          Showing {startEntry} to {endEntry} of {totalEntries} entries
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className={pageBtnCls(false, currentPage === 1)}
          disabled={currentPage === 1}
          onClick={() => onPageChange(1)}
        >
          {"<<"}
        </button>
        <button
          type="button"
          className={pageBtnCls(false, currentPage === 1)}
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          {"<"}
        </button>

        {pages.map((p, idx) =>
          p === "..." ? (
            <span
              key={`dots-${idx}`}
              className="min-w-[36px] h-9 flex items-center justify-center text-sm text-gray-400"
            >
              ...
            </span>
          ) : (
            <button
              key={p}
              type="button"
              className={pageBtnCls(p === currentPage)}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          className={pageBtnCls(false, currentPage === totalPages)}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          {">"}
        </button>
        <button
          type="button"
          className={pageBtnCls(false, currentPage === totalPages)}
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(totalPages)}
        >
          {">>"}
        </button>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const Dashboard = () => {
  // Filter UI
  const [showFilters, setShowFilters] = useState(false);

  // Filter option lists
  const [departments, setDepartments] = useState<FilterOption[]>([]);

  // Applied filter values (sent to API)
  const [appliedFilters, setAppliedFilters] = useState({
    gender: "Male",
    department_id: "",
    present: 2, // 2: All, 1: Present, 0: Absent
  });

  // Pending filter values (shown in dropdowns before Apply)
  const [pendingFilters, setPendingFilters] = useState({
    department_id: "",
    present: 2,
  });

  // Data states
  const [loading, setLoading] = useState(false);
  const [maleData, setMaleData] = useState<DashboardResponse | null>(null);
  const [femaleData, setFemaleData] = useState<DashboardResponse | null>(null);

  // Search
  const [maleSearch, setMaleSearch] = useState("");
  const [femaleSearch, setFemaleSearch] = useState("");

  // Countdown
  const [countdown, setCountdown] = useState(REFRESH_TIME);
  const [lastUpdate, setLastUpdate] = useState("");

  // Detail popup
  const [showDetail, setShowDetail] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffItem | null>(null);
  const [detailList, setDetailList] = useState<StaffDetail[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  // ─── Derived filter labels ─────────────────────────────────────────────────

  const appliedDeptLabel = appliedFilters.department_id
    ? (departments.find((d) => d.id === appliedFilters.department_id)?.name ??
      "")
    : "";

  const appliedPresentLabel =
    appliedFilters.present === 1
      ? "Present"
      : appliedFilters.present === 0
        ? "Absent"
        : "";

  const hasActiveFilters = !!appliedDeptLabel || appliedFilters.present !== 2;

  // ─── Countdown / auto-refresh ─────────────────────────────────────────────

  useEffect(() => {
    const now = new Date();
    const formatted =
      now
        .toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
        .replace(/ /g, "-") +
      " " +
      now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    setLastUpdate(formatted);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.location.reload();
          return REFRESH_TIME;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ─── Initial load ─────────────────────────────────────────────────────────

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  // ─── Fetch filter dropdown options ────────────────────────────────────────

  const fetchFilterOptions = async () => {
    try {
      const deptRes = await CommonService.GetAll("/DepartmentList");
      setDepartments(deptRes ?? []);
      fetchDashboardData(appliedFilters);
    } catch (error) {
      console.error("Error loading filter options:", error);
    }
  };

  // ─── Fetch dashboard data ─────────────────────────────────────────────────

  const fetchDashboardData = async (filters: typeof appliedFilters) => {
    setLoading(true);
    try {
      const [maleRes, femaleRes] = await Promise.all([
        CommonService.GetAllWithBody("/DashBoardStaffList", {
          gender: "Male",
          department_id: filters.department_id,
          present: Number(filters.present),
        }),
        CommonService.GetAllWithBody("/DashBoardStaffList", {
          gender: "Female",
          department_id: filters.department_id,
          present: Number(filters.present),
        }),
      ]);
      setMaleData(maleRes);
      setFemaleData(femaleRes);
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  // ─── Filter actions ───────────────────────────────────────────────────────

  // Matches reference: does NOT close the filter panel on apply
  const handleApplyFilter = () => {
    const newFilters = { ...appliedFilters, ...pendingFilters };
    setAppliedFilters(newFilters);
    fetchDashboardData(newFilters);
  };

  const handleClearFilter = () => {
    const cleared = { department_id: "", present: 2 };
    setPendingFilters(cleared);
    const newFilters = { ...appliedFilters, ...cleared };
    setAppliedFilters(newFilters);
    fetchDashboardData(newFilters);
    setShowFilters(false);
  };

  // ─── View staff detail popup ──────────────────────────────────────────────

  const formatDetailTime = (timeStr?: string) => {
    if (!timeStr) return "-";
    const m = moment(timeStr, [
      "HH:mm:ss",
      "HH:mm",
      "YYYY-MM-DD HH:mm:ss",
      "YYYY-MM-DDTHH:mm:ss",
      moment.ISO_8601,
    ]);
    return m.isValid() ? m.format("hh:mm A") : timeStr;
  };

  const handleViewDetail = async (staff: StaffItem) => {
    setSelectedStaff(staff);
    setDetailList([]);
    setShowDetail(true);
    setDetailLoading(true);
    try {
      const detail = await CommonService.GetAll(
        `/DashBoardStudentDetailList/${staff.id}`,
      );
      const sorted = (detail || [])
        .slice()
        .sort((a: StaffDetail, b: StaffDetail) =>
          moment(a.datatime, "HH:mm:ss").diff(moment(b.datatime, "HH:mm:ss")),
        );
      setDetailList(sorted);
    } catch (err) {
      console.error("Error fetching staff detail:", err);
    } finally {
      setDetailLoading(false);
    }
  };

  // ─── Derived data ─────────────────────────────────────────────────────────

  const maleCount = maleData?.count?.[0];
  const femaleCount = femaleData?.count?.[0];
  const totalCount = maleData?.Totalcount?.[0];

  const filteredMale = (maleData?.data ?? []).filter((s) => {
    const t = maleSearch.toLowerCase();
    return (
      s.name?.toLowerCase().includes(t) ||
      s.register_number?.toLowerCase().includes(t) ||
      s.department_name?.toLowerCase().includes(t) ||
      s.designation_name?.toLowerCase().includes(t)
    );
  });

  const filteredFemale = (femaleData?.data ?? []).filter((s) => {
    const t = femaleSearch.toLowerCase();
    return (
      s.name?.toLowerCase().includes(t) ||
      s.register_number?.toLowerCase().includes(t) ||
      s.department_name?.toLowerCase().includes(t) ||
      s.designation_name?.toLowerCase().includes(t)
    );
  });

  // ─── Circle countdown ─────────────────────────────────────────────────────

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const progress = (countdown / REFRESH_TIME) * circumference;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div>
      {/* ── AUTO REFRESH ROW ── */}
      <div className="flex justify-between mb-4">
        <div className="flex items-center gap-4">
          <p className="text-lg font-semibold">Auto Refresh in</p>
          <div className="relative flex justify-center items-center">
            <svg width="80" height="80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="#e6e6e6"
                strokeWidth="6"
                fill="none"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="#4cbf86"
                strokeWidth="6"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference - progress}
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <div className="absolute text-[18px] font-semibold text-[#4cbf86]">
              {countdown}
            </div>
          </div>
        </div>
        <div className="flex items-center">
          <p className="text-xl">
            Last Update On : <span className="font-bold">{lastUpdate}</span>
          </p>
        </div>
      </div>

      {/* ── FILTER TOGGLE BUTTON ── */}
      <div className="mb-6 flex justify-end">
        <button
          onClick={() => setShowFilters((prev) => !prev)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
        >
          {showFilters ? <X size={16} /> : <Filter size={16} />}
          {showFilters ? "Hide Filters" : "Show Filters"}
        </button>
      </div>

      {/* ── FILTER PANEL ── */}
      {showFilters && (
        <div className="h-full transition-all duration-300 bg-white dark:bg-gray-900 shadow-md dark:shadow-none rounded-2xl pb-3 mb-6">
          <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <h5 className="font-semibold text-lg">Filter Staff</h5>
          </div>

          <div className="p-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Department */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Department
                </label>
                <select
                  className={selectCls}
                  value={pendingFilters.department_id}
                  onChange={(e) =>
                    setPendingFilters((p) => ({
                      ...p,
                      department_id: e.target.value,
                    }))
                  }
                >
                  <option value="">All Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter (Present / Absent / All) */}
              {/* <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Attendance Status
                </label>
                <select
                  className={selectCls}
                  value={pendingFilters.present}
                  onChange={(e) =>
                    setPendingFilters((p) => ({
                      ...p,
                      present: Number(e.target.value),
                    }))
                  }
                >
                  <option value={2}>All</option>
                  <option value={1}>Present</option>
                  <option value={0}>Absent</option>
                </select>
              </div> */}
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={handleApplyFilter}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors font-medium"
              >
                {loading ? (
                  <>
                    <span className="animate-spin border-2 border-white !border-l-transparent rounded-full w-4 h-4" />
                    Loading...
                  </>
                ) : (
                  "Apply Filter"
                )}
              </button>

              <button
                onClick={handleClearFilter}
                className="px-5 py-2 bg-gray-200 text-gray-700 dark:bg-gray-600 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors font-medium"
              >
                Clear Filter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── OVERALL COUNT CARDS ── */}
      {totalCount && (
        <div className="h-full transition-all duration-300 bg-white dark:bg-gray-900 shadow-md dark:shadow-none rounded-2xl pb-3 mb-6">
          <div className="p-5">
            <h4 className="text-base font-semibold text-black dark:text-gray-500 tracking-wide mb-1">
              Total Staffs
            </h4>
            {/* ── APPLIED FILTER BADGES ── */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mb-4 pb-4 border-b border-gray-100 dark:border-gray-700">
                <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
                  Filters Applied:
                </span>
                {appliedDeptLabel && (
                  <FilterBadge
                    dot="bg-blue-500 dark:bg-blue-400"
                    label="Department"
                    value={appliedDeptLabel}
                    colorCls="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700"
                  />
                )}
                {appliedPresentLabel && (
                  <FilterBadge
                    dot={appliedFilters.present === 1 ? "bg-green-500" : "bg-red-500"}
                    label="Status"
                    value={appliedPresentLabel}
                    colorCls={
                      appliedFilters.present === 1
                        ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700"
                        : "bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700"
                    }
                  />
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-4">
              <CountCard
                icon={<Users className="text-white w-5 h-5" />}
                iconBg="bg-blue-500"
                value={totalCount.total_staff}
                label="Total Staff"
              />
              <CountCard
                icon={<UserCheck className="text-white w-5 h-5" />}
                iconBg="bg-green-500"
                value={totalCount.total_present_staff}
                label="Total Present"
              />
              <CountCard
                icon={<UserX className="text-white w-5 h-5" />}
                iconBg="bg-red-500"
                value={totalCount.total_absent_staff}
                label="Total Absent"
              />
            </div>
          </div>
        </div>
      )}

      {/* ── MALE & FEMALE TABS ── */}
      <div className="h-full transition-all duration-300 bg-white dark:bg-gray-900 shadow-md dark:shadow-none rounded-2xl pb-3 mb-6">
        <Tab.Group>
          <Tab.List className="flex flex-wrap border-b border-gray-200 dark:border-gray-700 px-5 pt-4">
            {[
              {
                label: "Male",
                icon: (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    height="18px"
                    viewBox="0 -960 960 960"
                    width="18px"
                    fill="currentColor"
                  >
                    <path d="M400-80v-280h-80v-240q0-33 23.5-56.5T400-680h160q33 0 56.5 23.5T640-600v240h-80v280H400Zm80-640q-33 0-56.5-23.5T400-800q0-33 23.5-56.5T480-880q33 0 56.5 23.5T560-800q0 33-23.5 56.5T480-720Z" />
                  </svg>
                ),
              },
              {
                label: "Female",
                icon: (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    height="18px"
                    viewBox="0 -960 960 960"
                    width="18px"
                    fill="currentColor"
                  >
                    <path d="M400-80v-240H280l122-308q10-24 31-38t47-14q26 0 47 14t31 38l122 308H560v240H400Zm80-640q-33 0-56.5-23.5T400-800q0-33 23.5-56.5T480-880q33 0 56.5 23.5T560-800q0 33-23.5 56.5T480-720Z" />
                  </svg>
                ),
              },
            ].map(({ label, icon }) => (
              <Tab key={label} as={Fragment}>
                {({ selected }) => (
                  <button
                    type="button"
                    className={`-mb-[1px] flex items-center gap-2 px-5 py-2 border-b-2 transition-all duration-200 rounded-t-lg text-sm font-medium
                      ${selected
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-transparent text-gray-700 dark:text-gray-300 border-transparent hover:bg-blue-100 dark:hover:bg-gray-700"
                      }`}
                  >
                    {icon}
                    {label}
                  </button>
                )}
              </Tab>
            ))}
          </Tab.List>

          <Tab.Panels>
            {/* ── MALE PANEL ── */}
            <Tab.Panel unmount={false}>
              <div className="p-5">
                {maleCount && (
                  <div className="flex flex-wrap gap-4 mb-5">
                    <CountCard
                      icon={<Users className="text-white w-5 h-5" />}
                      iconBg="bg-blue-400"
                      value={maleCount.gender_staff}
                      label="Total Male"
                    />
                    <CountCard
                      icon={<UserCheck className="text-white w-5 h-5" />}
                      iconBg="bg-green-400"
                      value={maleCount.present_staff}
                      label="Present"
                    />
                    <CountCard
                      icon={<UserX className="text-white w-5 h-5" />}
                      iconBg="bg-red-400"
                      value={maleCount.absent_staff}
                      label="Absent"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex flex-wrap gap-2">
                    <h5 className="font-semibold text-base text-gray-900 dark:text-gray-100">
                      Male List
                      <span className="ml-2 text-sm font-normal text-indigo-500">
                        {[appliedDeptLabel, appliedPresentLabel].filter(Boolean).join(" - ")}
                      </span>
                    </h5>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      Attendance Status:
                    </label>
                    <select
                      className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring focus:ring-purple-300 bg-white text-black dark:bg-gray-800 dark:text-white text-sm"
                      value={appliedFilters.present}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const newFilters = { ...appliedFilters, present: val };
                        setPendingFilters((p) => ({ ...p, present: val }));
                        setAppliedFilters(newFilters);
                        fetchDashboardData(newFilters);
                      }}
                    >
                      <option value={2}>All</option>
                      <option value={1}>Present</option>
                      <option value={0}>Absent</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      placeholder="Search..."
                      className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring focus:ring-purple-300 bg-white text-black dark:bg-gray-800 dark:text-white dark:border-gray-600 text-sm w-60"
                      value={maleSearch}
                      onChange={(e) => setMaleSearch(e.target.value)}
                    />
                  </div>
                </div>

                <StaffTable
                  staffList={filteredMale}
                  loading={loading}
                  onView={handleViewDetail}
                />
              </div>
            </Tab.Panel>

            {/* ── FEMALE PANEL ── */}
            <Tab.Panel unmount={false}>
              <div className="p-5">
                {femaleCount && (
                  <div className="flex flex-wrap gap-4 mb-5">
                    <CountCard
                      icon={<Users className="text-white w-5 h-5" />}
                      iconBg="bg-blue-400"
                      value={femaleCount.gender_staff}
                      label="Total Female"
                    />
                    <CountCard
                      icon={<UserCheck className="text-white w-5 h-5" />}
                      iconBg="bg-green-400"
                      value={femaleCount.present_staff}
                      label="Present"
                    />
                    <CountCard
                      icon={<UserX className="text-white w-5 h-5" />}
                      iconBg="bg-red-400"
                      value={femaleCount.absent_staff}
                      label="Absent"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h5 className="font-semibold text-base text-gray-900 dark:text-gray-100">
                    Female List
                    <span className="ml-2 text-sm font-normal text-indigo-500">
                      {[appliedDeptLabel, appliedPresentLabel].filter(Boolean).join(" - ")}
                    </span>
                  </h5>
                  <div>
                     <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        Attendance Status:
                      </label>
                      <select
                        className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring focus:ring-purple-300 bg-white text-black dark:bg-gray-800 dark:text-white text-sm"
                        value={appliedFilters.present}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          const newFilters = { ...appliedFilters, present: val };
                          setPendingFilters((p) => ({ ...p, present: val }));
                          setAppliedFilters(newFilters);
                          fetchDashboardData(newFilters);
                        }}
                      >
                        <option value={2}>All</option>
                        <option value={1}>Present</option>
                        <option value={0}>Absent</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="text"
                      placeholder="Search..."
                      className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring focus:ring-purple-300 bg-white text-black dark:bg-gray-800 dark:text-white dark:border-gray-600 text-sm w-60"
                      value={femaleSearch}
                      onChange={(e) => setFemaleSearch(e.target.value)}
                    />
                  </div>
                </div>

                <StaffTable
                  staffList={filteredFemale}
                  loading={loading}
                  onView={handleViewDetail}
                />
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </div>

      {/* ── DETAIL POPUP ── */}
      {showDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <img
                  src={selectedStaff?.image ?? noImage}
                  alt={selectedStaff?.name}
                  className="w-12 h-12 rounded-lg object-cover border-2 border-gray-300 dark:border-gray-600 shadow-md"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = noImage;
                  }}
                />
                <div>
                  <h5 className="font-semibold text-lg text-gray-900 dark:text-gray-100">
                    {selectedStaff?.name}
                  </h5>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {[
                      selectedStaff?.register_number,
                      selectedStaff?.department_name,
                      selectedStaff?.designation_name,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDetail(false)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            {/* ── FILTER CONTEXT STRIP (inside popup) ── */}
            {hasActiveFilters && (
              <div className="px-6 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mr-1">
                  Filters:
                </span>
                {appliedDeptLabel && (
                  <FilterBadge
                    dot="bg-blue-400"
                    label="Department"
                    value={appliedDeptLabel}
                    colorCls="bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800"
                  />
                )}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4">
              {detailLoading ? (
                <div className="min-h-[200px] grid place-content-center">
                  <span className="animate-spin border-2 border-gray-600 !border-l-transparent rounded-full w-6 h-6" />
                </div>
              ) : detailList.length === 0 ? (
                <div className="min-h-[200px] grid place-content-center text-gray-500 text-base">
                  No activity records found
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-100 dark:bg-gray-700">
                      <tr>
                        {["#", "Name", "Type", "Time"].map((h) => (
                          <th
                            key={h}
                            className="px-4 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                      {detailList.map((d, i) => (
                        <tr
                          key={i}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700"
                        >
                          <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {i + 1}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {d.model_name}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold uppercase
                                ${d.type === "in"
                                  ? "bg-green-200 text-green-800 dark:bg-green-900 dark:text-green-300"
                                  : "bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-300"
                                }`}
                            >
                              {d.type}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {formatDetailTime(d.datatime)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button
                onClick={() => setShowDetail(false)}
                className="flex items-center gap-2 px-4 py-2 bg-black hover:bg-gray-800 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Staff Table Sub-component (with pagination) ──────────────────────────────

const StaffTable = ({
  staffList,
  loading,
  onView,
}: {
  staffList: StaffItem[];
  loading: boolean;
  onView: (staff: StaffItem) => void;
}) => {
  const [pageSize, setPageSize] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);

  // Reset to page 1 whenever the underlying list changes (e.g. search/filter)
  useEffect(() => {
    setCurrentPage(1);
  }, [staffList.length]);

  const totalEntries = staffList.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / pageSize));

  // Keep currentPage in range if pageSize changes and pushes it out of bounds
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const paginatedList = staffList.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-[200px] grid place-content-center">
        <span className="animate-spin border-2 border-gray-600 !border-l-transparent rounded-full w-6 h-6" />
      </div>
    );
  }

  if (staffList.length === 0) {
    return (
      <div className="min-h-[200px] grid place-content-center text-gray-500 text-base">
        No staff found
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-100 dark:bg-gray-700">
            <tr>
              {[
                "Image",
                "Name",
                "Reg. No.",
                "Department / Designation",
                "Mobile",
                "Attendance Status",
                "Action",
              ].map((h) => (
                <th
                  key={h}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {paginatedList.map((staff, idx) => {
              const isPresent =
                staff.present === 1 ||
                staff.present === "1" ||
                String(staff.present).toLowerCase() === "present";

              return (
                <tr
                  key={staff.id ?? idx}
                  className="hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {/* Image */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <img
                      src={staff.image ?? noImage}
                      alt="Profile"
                      className="w-14 h-14 rounded-lg object-cover border-2 border-gray-300 dark:border-gray-600 shadow"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = noImage;
                      }}
                    />
                  </td>

                  {/* Name */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {staff.name}
                    </div>
                    <div className="text-xs text-gray-400">{staff.email}</div>
                  </td>

                  {/* Reg No */}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                    {staff.register_number}
                  </td>

                  {/* Dept / Designation */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm text-blue-500">{staff.department_name}</p>
                    <p className="text-sm text-violet-500">
                      {staff.designation_name ?? "—"}
                    </p>
                  </td>

                  {/* Mobile */}
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                    {staff.mobile_number}
                  </td>

                  {/* Attendance Status */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    {isPresent ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 border border-green-200 dark:border-green-800">
                        Present
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border border-red-200 dark:border-red-800">
                        Absent
                      </span>
                    )}
                  </td>

                  {/* Action */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => onView(staff)}
                      title="View Details"
                      className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── PAGINATION BAR ── */}
      <PaginationBar
        totalEntries={totalEntries}
        pageSize={pageSize}
        currentPage={currentPage}
        onPageSizeChange={handlePageSizeChange}
        onPageChange={setCurrentPage}
      />
    </div>
  );
};

export default Dashboard;